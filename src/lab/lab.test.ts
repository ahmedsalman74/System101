import { describe, expect, it } from "vitest";
import { clone, edge, node, parseDesign } from "./build";
import { CHALLENGES, evaluate, getChallenge } from "./challenges";
import { chaosTest, simulate } from "./simulate";
import { TEMPLATES } from "./templates";
import type { Design } from "./types";

const set = (d: Design, id: string, config: Design["nodes"][number]["config"]) => {
  const n = d.nodes.find((x) => x.id === id)!;
  n.config = { ...n.config, ...config };
  return d;
};

describe("simulate", () => {
  const base = (): Design => ({
    version: 1,
    name: "t",
    traffic: 3000,
    nodes: [node("u", "users", [0, 0], "u"), node("s", "server", [3, 0], "s", { instances: 1 }), node("d", "database", [6, 0], "d")],
    edges: [edge("u", "s"), edge("s", "d")],
  });

  it("drops what a component can't serve", () => {
    const r = simulate(base());
    expect(r.nodes.s.served).toBe(1500);
    expect(r.errorRate).toBeCloseTo(0.5 + (1500 - 1500 >= 0 ? 0 : 0), 2);
    expect(r.nodes.s.state).toBe("overloaded");
  });

  it("more instances add capacity and cost", () => {
    const d = set(base(), "s", { instances: 2 });
    const r = simulate(d);
    expect(r.nodes.s.served).toBe(3000);
    expect(r.nodes.d.load).toBe(3000); // database now the bottleneck (2,000)
    expect(r.errorRate).toBeCloseTo(1000 / 3000, 3);
    expect(r.cost).toBe(80 * 2 + 150);
  });

  it("cache-aside sends only misses to the database", () => {
    const d = set(base(), "s", { instances: 2 });
    d.nodes.push(node("c", "cache", [6, -3], "c", { hitRatio: 0.9 }));
    d.edges.push(edge("s", "c"));
    const r = simulate(d);
    expect(r.nodes.c.load).toBe(3000);
    expect(r.nodes.d.load).toBeCloseTo(300);
    expect(r.errorRate).toBe(0);
  });

  it("a failed cache falls through to the database (stampede), not to errors at the cache", () => {
    const d = set(base(), "s", { instances: 2 });
    d.nodes.push(node("c", "cache", [6, -3], "c", { hitRatio: 0.9, failed: true }));
    d.edges.push(edge("s", "c"));
    const r = simulate(d);
    expect(r.nodes.d.load).toBe(3000);
    expect(r.nodes.c.dropped).toBe(0);
  });

  it("load balancers skip failed targets; plain callers don't", () => {
    const d: Design = {
      version: 1, name: "lb", traffic: 1000,
      nodes: [
        node("u", "users", [0, 0], "u"), node("lb", "loadbalancer", [3, 0], "lb"),
        node("a", "server", [6, -2], "a"), node("b", "server", [6, 2], "b", { failed: true }),
      ],
      edges: [edge("u", "lb"), edge("lb", "a"), edge("lb", "b")],
    };
    expect(simulate(d).errorRate).toBe(0);
    d.nodes[1] = node("lb", "server", [3, 0], "plain", { instances: 2 });
    expect(simulate(d).errorRate).toBeCloseTo(0.5);
  });

  it("queues buffer instead of dropping and hide worker latency", () => {
    const d: Design = {
      version: 1, name: "q", traffic: 1200,
      nodes: [node("u", "users", [0, 0], "u"), node("api", "server", [3, 0], "api"), node("q", "queue", [6, 0], "q"), node("w", "worker", [9, 0], "w")],
      edges: [edge("u", "api"), edge("api", "q"), edge("q", "w")],
    };
    const r = simulate(d);
    expect(r.errorRate).toBe(0);
    expect(r.backlog).toBeCloseTo(900);
    expect(r.p95).toBeLessThan(150);
  });

  it("chaos test finds single points of failure", () => {
    const d = set(base(), "s", { instances: 3 });
    d.traffic = 1000;
    const c = chaosTest(d);
    expect(c.results.find((r) => r.node === "d")!.errorRate).toBe(1);
    expect(c.results.find((r) => r.node === "s")!.errorRate).toBe(0);
  });

  it("templates run without errors", () => {
    for (const t of TEMPLATES.filter((t) => t.id !== "blank")) {
      expect(simulate(t.design).errorRate, t.id).toBeLessThan(0.01);
    }
  });
});

/** Reference solutions: each must earn 3 stars. */
const SOLUTIONS: Record<string, (d: Design) => Design> = {
  "black-friday": (d) => {
    set(d, "app", { instances: 4 });
    set(d, "db", { instances: 2 });
    d.nodes.push(node("lb", "loadbalancer", [2, 0], "lb", { instances: 2 }), node("cache", "cache", [8, -3], "cache", { instances: 2, hitRatio: 0.9 }));
    d.edges = [edge("users", "lb"), edge("lb", "app"), edge("app", "db"), edge("app", "cache")];
    return d;
  },
  "slow-homepage": (d) => {
    set(d, "lb", { instances: 2 });
    set(d, "db", { instances: 2 });
    d.nodes.push(node("cache", "cache", [9, -3], "cache", { instances: 2, hitRatio: 0.9 }));
    d.edges.push(edge("app", "cache"));
    return d;
  },
  "email-backlog": (d) => {
    set(d, "api", { instances: 2 });
    set(d, "mail", { instances: 5 });
    d.nodes.push(node("q", "queue", [6, 0], "queue", { instances: 2 }));
    d.edges = [edge("users", "api"), edge("api", "q"), edge("q", "mail")];
    return d;
  },
  "no-single-point": (d) => {
    set(d, "lb", { instances: 2 });
    set(d, "cache", { instances: 2 });
    set(d, "db", { instances: 2 });
    return d;
  },
  "go-global": (d) => {
    set(d, "app", { instances: 2 });
    d.nodes.push(node("cdn", "cdn", [2, 0], "cdn", { hitRatio: 0.85 }));
    d.edges = d.edges.filter((e) => e.from !== "users");
    d.edges.push(edge("users", "cdn"), edge("cdn", "lb"));
    return d;
  },
};

describe.each(CHALLENGES.map((c) => [c.id, c] as const))("challenge %s", (id, ch) => {
  it("starts unsolved", () => {
    expect(evaluate(ch, clone(ch.start)).stars).toBe(0);
  });

  it("has a 3-star solution", () => {
    const e = evaluate(ch, SOLUTIONS[id](clone(ch.start)));
    expect(e.objectives.filter((o) => !o.pass).map((o) => `${o.objective.type}=${o.value}`)).toEqual([]);
    expect(e.stars).toBe(3);
  });

  it("rejects designs that delete locked components", () => {
    const d = clone(ch.start);
    const locked = d.nodes.find((n) => n.locked && n.kind !== "users")!;
    d.nodes = d.nodes.filter((n) => n !== locked);
    expect(evaluate(ch, d).valid).toBe(false);
  });
});

describe("parseDesign", () => {
  it("round-trips a valid design and rejects junk", () => {
    const d = getChallenge("black-friday")!.start;
    expect(parseDesign(JSON.parse(JSON.stringify(d)))?.nodes).toHaveLength(d.nodes.length);
    expect(parseDesign({ nodes: "x" })).toBeNull();
    expect(parseDesign({ nodes: [{ id: "a", kind: "rocket", at: [0, 0] }], edges: [] })).toBeNull();
  });
});
