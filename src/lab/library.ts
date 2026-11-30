import type { L10n, NodeKind } from "@/content/types";
import { CATALOG, PALETTE_ORDER } from "./catalog";
import type { KindSpec, LabNode, LabNodeConfig } from "./types";

/**
 * The component library: every block a learner can drag into the Design Lab.
 *
 * Each item *behaves* like one of the 11 simulated kinds (`kind`) and may
 * tune that behaviour (`spec`: capacity, latency, cost, managed). It *looks*
 * like a 3D isometric block (`look`: shape, material, glyph). Product names
 * are used descriptively; we draw our own blocks and use no vendor logos.
 */

export type Provider = "generic" | "oss" | "aws" | "gcp" | "azure" | "cloudflare";

export const PROVIDERS: { id: Provider; name: L10n; accent?: string; ink?: string }[] = [
  { id: "generic", name: { en: "Generic", ar: "عام" } },
  { id: "oss", name: { en: "Open source", ar: "مفتوح المصدر" }, accent: "#8a94a6", ink: "#0f0e0d" },
  { id: "aws", name: { en: "AWS", ar: "AWS" }, accent: "#ff9900", ink: "#1a1004" },
  { id: "gcp", name: { en: "Google Cloud", ar: "Google Cloud" }, accent: "#4285f4", ink: "#ffffff" },
  { id: "azure", name: { en: "Azure", ar: "Azure" }, accent: "#0a78d4", ink: "#ffffff" },
  { id: "cloudflare", name: { en: "Cloudflare", ar: "Cloudflare" }, accent: "#f6821f", ink: "#1a0c02" },
];

/** Extra 3D shapes on top of the kind's default one. */
export type Shape = "function" | "bucket" | "container" | "stream" | "warehouse" | "search" | "shield";

export interface Look {
  shape?: Shape;
  /** Mid-tone material (CSS color or var). */
  material?: string;
  /** Short tag printed on the block, e.g. "S3", "λ". */
  glyph?: string;
  /** Provider accent for the tag and status strip. */
  accent?: string;
  ink?: string;
}

export interface LibraryItem {
  id: string;
  provider: Provider;
  kind: NodeKind;
  name: L10n;
  blurb: L10n;
  look?: Look;
  spec?: Partial<Pick<KindSpec, "capacity" | "latency" | "cost" | "managed">>;
  defaults?: LabNodeConfig;
  keywords?: string;
}

/* ---------------------------------------------------------- materials */

const M = {
  compute: "var(--mat-compute)",
  data: "var(--mat-data)",
  network: "var(--mat-network)",
  queue: "var(--mat-queue)",
  storage: "#4fb477",
  fn: "#f2c14e",
  security: "#7f8ea3",
  analytics: "#2fb3a6",
  search: "#e07a5f",
};

const same = (s: string): L10n => ({ en: s, ar: s });
const b = (en: string, ar: string): L10n => ({ en, ar });

type Def = [
  id: string,
  kind: NodeKind,
  name: string,
  blurb: L10n,
  look: Omit<Look, "accent" | "ink">,
  spec?: LibraryItem["spec"],
  keywords?: string,
  defaults?: LabNodeConfig,
];

function collection(provider: Provider, defs: Def[]): LibraryItem[] {
  const p = PROVIDERS.find((x) => x.id === provider)!;
  return defs.map(([id, kind, name, blurb, look, spec, keywords, defaults]) => ({
    id,
    provider,
    kind,
    name: same(name),
    blurb,
    look: { ...look, accent: p.accent, ink: p.ink },
    spec,
    keywords,
    defaults,
  }));
}

/* -------------------------------------------------------------- generic */

const BASE: LibraryItem[] = PALETTE_ORDER.map((k) => ({
  id: k,
  provider: "generic" as const,
  kind: k,
  name: CATALOG[k].name,
  blurb: CATALOG[k].blurb,
}));

const GENERIC_EXTRA: LibraryItem[] = ([
  { id: "object-storage", kind: "database", name: b("Object storage", "Object storage"), blurb: b("Files and blobs, practically unlimited", "ملفات و Blobs، مساحة تقريبًا مالهاش آخر"), look: { shape: "bucket", material: M.storage }, spec: { capacity: 100_000, latency: 20, cost: 25, managed: true }, keywords: "blob files images s3 bucket" },
  { id: "serverless", kind: "server", name: b("Serverless function", "Serverless function"), blurb: b("Scales automatically, pay per use", "بيكبر لوحده، وبتدفع على قد الاستخدام"), look: { shape: "function", material: M.fn, glyph: "λ" }, spec: { capacity: 10_000, latency: 45, cost: 30, managed: true }, keywords: "lambda faas function" },
  { id: "container-cluster", kind: "server", name: b("Container cluster", "Container cluster"), blurb: b("Containers scheduled across machines", "Containers متوزعة على كذا ماكينة"), look: { shape: "container", material: M.compute }, spec: { capacity: 1_500, cost: 70 }, keywords: "kubernetes k8s docker pods" },
  { id: "nosql", kind: "database", name: b("NoSQL database", "NoSQL database"), blurb: b("Key-value or document store that scales out", "Key-value أو Documents وبيكبر أفقي"), look: { material: M.data, glyph: "NoSQL" }, spec: { capacity: 20_000, latency: 6, cost: 120 }, keywords: "document key value dynamo mongo cassandra" },
  { id: "search-index", kind: "database", name: b("Search index", "Search index"), blurb: b("Full-text search over your data", "بحث نصي في الداتا بتاعتك"), look: { shape: "search", material: M.search }, spec: { capacity: 4_000, latency: 15, cost: 140 }, keywords: "elasticsearch opensearch full text" },
  { id: "data-warehouse", kind: "database", name: b("Data warehouse", "Data warehouse"), blurb: b("Analytics over huge datasets", "تحليلات على داتا ضخمة"), look: { shape: "warehouse", material: M.analytics }, spec: { capacity: 500, latency: 800, cost: 300, managed: true }, keywords: "analytics olap bigquery redshift" },
  { id: "event-stream", kind: "queue", name: b("Event stream", "Event stream"), blurb: b("Ordered, replayable log of events", "Log مرتب للأحداث وتقدر تعيده"), look: { shape: "stream", material: M.queue }, spec: { capacity: 100_000, latency: 5 }, keywords: "kafka kinesis log events" },
  { id: "pubsub-topic", kind: "queue", name: b("Pub/sub topic", "Pub/sub topic"), blurb: b("Fan out one message to many subscribers", "رسالة واحدة توصل لكذا مشترك"), look: { shape: "stream", material: M.queue, glyph: "pub" }, spec: { managed: true }, keywords: "fanout notifications sns" },
  { id: "waf", kind: "gateway", name: b("Web firewall (WAF)", "Web firewall (WAF)"), blurb: b("Blocks attacks before they reach you", "بيوقف الهجمات قبل ما توصلك"), look: { shape: "shield", material: M.security }, spec: { capacity: 50_000, latency: 2, cost: 20, managed: true }, keywords: "security ddos firewall" },
  { id: "auth-service", kind: "gateway", name: b("Auth service", "Auth service"), blurb: b("Sign-in, tokens and sessions", "تسجيل دخول و Tokens و Sessions"), look: { shape: "shield", material: M.security, glyph: "auth" }, spec: { capacity: 5_000, latency: 15, cost: 40 }, keywords: "login oauth identity jwt" },
  { id: "scheduler", kind: "worker", name: b("Cron scheduler", "Cron scheduler"), blurb: b("Runs jobs on a schedule", "بيشغّل Jobs في مواعيد ثابتة"), look: { material: M.compute, glyph: "cron" }, keywords: "cron jobs batch timer" },
] satisfies Omit<LibraryItem, "provider">[]).map((x) => ({ ...x, provider: "generic" as const }));

/* --------------------------------------------------------- open source */

const OSS = collection("oss", [
  ["oss-nginx", "loadbalancer", "NGINX", b("Reverse proxy and load balancer", "Reverse proxy و Load balancer"), { glyph: "NGX" }, undefined, "proxy web server"],
  ["oss-haproxy", "loadbalancer", "HAProxy", b("High-performance TCP/HTTP load balancer", "Load balancer سريع لـ TCP و HTTP"), { glyph: "HAP" }, { capacity: 40_000, latency: 1 }],
  ["oss-kubernetes", "server", "Kubernetes", b("Runs and scales your containers", "بيشغّل الـ Containers ويكبّرها"), { shape: "container", glyph: "K8s" }, { cost: 70 }, "k8s pods containers"],
  ["oss-postgres", "database", "PostgreSQL", b("Relational database, SQL", "داتابيز علائقية، SQL"), { glyph: "PG" }, undefined, "sql relational postgres"],
  ["oss-mysql", "database", "MySQL", b("Relational database, SQL", "داتابيز علائقية، SQL"), { glyph: "SQL" }, undefined, "sql relational mariadb"],
  ["oss-mongodb", "database", "MongoDB", b("Document database", "داتابيز Documents"), { glyph: "MDB" }, { capacity: 8_000, latency: 8 }, "nosql document"],
  ["oss-cassandra", "database", "Apache Cassandra", b("Wide-column store built to scale writes", "Wide-column بيستحمل كتابة كتير جدًا"), { glyph: "CAS" }, { capacity: 25_000, latency: 6, cost: 180 }, "nosql wide column"],
  ["oss-redis", "cache", "Redis", b("In-memory cache and data structures", "Cache في الميموري و Data structures"), { glyph: "RDS" }, undefined, "cache in memory"],
  ["oss-memcached", "cache", "Memcached", b("Simple, fast in-memory cache", "Cache بسيط وسريع في الميموري"), { glyph: "MC" }, { cost: 30 }],
  ["oss-elasticsearch", "database", "Elasticsearch", b("Search and log analytics engine", "محرك بحث وتحليل Logs"), { shape: "search", material: M.search }, { capacity: 4_000, latency: 15, cost: 140 }, "search full text elk"],
  ["oss-kafka", "queue", "Apache Kafka", b("Distributed event streaming", "Event streaming موزع"), { shape: "stream", glyph: "KFK" }, { capacity: 100_000, latency: 5 }, "stream events log"],
  ["oss-rabbitmq", "queue", "RabbitMQ", b("Message broker with flexible routing", "Message broker وتوجيه مرن"), { glyph: "RMQ" }, { capacity: 30_000 }, "amqp broker"],
  ["oss-minio", "database", "MinIO", b("S3-compatible object storage", "Object storage متوافق مع S3"), { shape: "bucket", material: M.storage }, { capacity: 50_000, latency: 20, cost: 40 }, "object storage s3"],
]);

/* ----------------------------------------------------------------- AWS */

const AWS = collection("aws", [
  ["aws-ec2", "server", "Amazon EC2", b("Virtual servers in the cloud", "سيرفرات افتراضية على الـ Cloud"), { glyph: "EC2" }, undefined, "vm instance compute"],
  ["aws-lambda", "server", "AWS Lambda", b("Serverless functions, pay per request", "Serverless functions، بتدفع على الـ Request"), { shape: "function", material: M.fn, glyph: "λ" }, { capacity: 10_000, latency: 45, cost: 30, managed: true }, "serverless function faas"],
  ["aws-ecs", "server", "Amazon ECS / Fargate", b("Run containers without managing servers", "شغّل Containers من غير ما تدير سيرفرات"), { shape: "container", glyph: "ECS" }, { cost: 70 }, "containers docker fargate"],
  ["aws-eks", "server", "Amazon EKS", b("Managed Kubernetes", "Kubernetes مُدار"), { shape: "container", glyph: "EKS" }, { cost: 75 }, "kubernetes k8s"],
  ["aws-alb", "loadbalancer", "Elastic Load Balancing", b("Application and network load balancers", "Load balancers للـ Application والـ Network"), { glyph: "ELB" }, { managed: true }, "alb nlb load balancer"],
  ["aws-api-gateway", "gateway", "Amazon API Gateway", b("Managed front door for your APIs", "باب مُدار للـ APIs بتاعتك"), { glyph: "API" }, { capacity: 10_000, cost: 35, managed: true }, "rest http api"],
  ["aws-cloudfront", "cdn", "Amazon CloudFront", b("Global CDN", "CDN عالمي"), { glyph: "CF" }, undefined, "cdn edge cache"],
  ["aws-route53", "dns", "Amazon Route 53", b("DNS with health checks", "DNS مع Health checks"), { glyph: "R53" }, undefined, "dns routing"],
  ["aws-rds", "database", "Amazon RDS", b("Managed relational databases", "داتابيز علائقية مُدارة"), { glyph: "RDS" }, undefined, "postgres mysql sql relational"],
  ["aws-aurora", "database", "Amazon Aurora", b("High-throughput managed SQL", "SQL مُدار بقدرة عالية"), { glyph: "AUR" }, { capacity: 5_000, cost: 300 }, "postgres mysql sql"],
  ["aws-dynamodb", "database", "Amazon DynamoDB", b("Serverless key-value database", "داتابيز Key-value من غير سيرفرات"), { glyph: "DDB" }, { capacity: 40_000, latency: 6, cost: 120, managed: true }, "nosql key value"],
  ["aws-s3", "database", "Amazon S3", b("Object storage", "Object storage"), { shape: "bucket", material: M.storage, glyph: "S3" }, { capacity: 100_000, latency: 20, cost: 25, managed: true }, "object storage bucket files"],
  ["aws-elasticache", "cache", "Amazon ElastiCache", b("Managed Redis or Memcached", "Redis أو Memcached مُدار"), { glyph: "EC" }, undefined, "redis memcached cache"],
  ["aws-sqs", "queue", "Amazon SQS", b("Fully managed message queue", "Message queue مُدار بالكامل"), { glyph: "SQS" }, { managed: true }, "queue messages"],
  ["aws-sns", "queue", "Amazon SNS", b("Pub/sub notifications", "Pub/sub للإشعارات"), { shape: "stream", glyph: "SNS" }, { managed: true }, "pubsub fanout notifications"],
  ["aws-kinesis", "queue", "Amazon Kinesis", b("Real-time data streams", "Data streams لحظية"), { shape: "stream", glyph: "KDS" }, { capacity: 100_000, latency: 5 }, "stream events"],
  ["aws-msk", "queue", "Amazon MSK", b("Managed Apache Kafka", "Apache Kafka مُدار"), { shape: "stream", glyph: "MSK" }, { capacity: 100_000, latency: 5 }, "kafka stream"],
  ["aws-eventbridge", "queue", "Amazon EventBridge", b("Event bus between services", "Event bus بين الـ Services"), { glyph: "EB" }, { managed: true }, "events bus"],
  ["aws-opensearch", "database", "Amazon OpenSearch", b("Managed search and analytics", "بحث وتحليلات مُدارة"), { shape: "search", material: M.search, glyph: "OS" }, { capacity: 4_000, latency: 15, cost: 140 }, "elasticsearch search"],
  ["aws-redshift", "database", "Amazon Redshift", b("Data warehouse", "Data warehouse"), { shape: "warehouse", material: M.analytics, glyph: "RS" }, { capacity: 500, latency: 800, cost: 300 }, "analytics warehouse"],
  ["aws-waf", "gateway", "AWS WAF", b("Web application firewall", "Web application firewall"), { shape: "shield", material: M.security, glyph: "WAF" }, { capacity: 50_000, latency: 2, cost: 20, managed: true }, "security firewall"],
  ["aws-cognito", "gateway", "Amazon Cognito", b("User sign-up and sign-in", "تسجيل وتسجيل دخول المستخدمين"), { shape: "shield", material: M.security, glyph: "COG" }, { capacity: 5_000, latency: 15, cost: 40, managed: true }, "auth identity login"],
  ["aws-step-functions", "worker", "AWS Step Functions", b("Workflow orchestration", "تنظيم الـ Workflows"), { glyph: "SFN" }, { capacity: 1_000, latency: 100, cost: 40 }, "workflow orchestration"],
]);

/* ---------------------------------------------------------------- GCP */

const GCP = collection("gcp", [
  ["gcp-compute-engine", "server", "Compute Engine", b("Virtual machines", "Virtual machines"), { glyph: "GCE" }, undefined, "vm instance"],
  ["gcp-cloud-run", "server", "Cloud Run", b("Serverless containers", "Containers من غير سيرفرات"), { shape: "container", material: M.fn, glyph: "RUN" }, { capacity: 8_000, latency: 40, cost: 35, managed: true }, "serverless containers"],
  ["gcp-functions", "server", "Cloud Run functions", b("Event-driven serverless functions", "Serverless functions بتشتغل على الأحداث"), { shape: "function", material: M.fn, glyph: "fn" }, { capacity: 10_000, latency: 45, cost: 30, managed: true }, "cloud functions serverless faas"],
  ["gcp-gke", "server", "Google Kubernetes Engine", b("Managed Kubernetes", "Kubernetes مُدار"), { shape: "container", glyph: "GKE" }, { cost: 75 }, "kubernetes k8s"],
  ["gcp-load-balancing", "loadbalancer", "Cloud Load Balancing", b("Global load balancing", "Load balancing عالمي"), { glyph: "GLB" }, { capacity: 100_000, managed: true }, "load balancer global"],
  ["gcp-api-gateway", "gateway", "API Gateway", b("Managed gateway for APIs", "Gateway مُدار للـ APIs"), { glyph: "API" }, { capacity: 10_000, managed: true }, "api"],
  ["gcp-apigee", "gateway", "Apigee", b("API management platform", "منصة لإدارة الـ APIs"), { glyph: "APX" }, { capacity: 15_000, cost: 60 }, "api management"],
  ["gcp-cdn", "cdn", "Cloud CDN", b("Google's global edge cache", "Edge cache عالمي من Google"), { glyph: "CDN" }, undefined, "cdn edge"],
  ["gcp-dns", "dns", "Cloud DNS", b("Managed DNS", "DNS مُدار"), { glyph: "DNS" }, undefined, "dns"],
  ["gcp-cloud-sql", "database", "Cloud SQL", b("Managed PostgreSQL, MySQL, SQL Server", "PostgreSQL و MySQL و SQL Server مُدارين"), { glyph: "SQL" }, undefined, "postgres mysql relational"],
  ["gcp-spanner", "database", "Cloud Spanner", b("Globally consistent SQL at scale", "SQL متسق عالميًا وعلى نطاق كبير"), { glyph: "SPN" }, { capacity: 10_000, latency: 10, cost: 400, managed: true }, "sql global distributed"],
  ["gcp-firestore", "database", "Firestore", b("Serverless document database", "داتابيز Documents من غير سيرفرات"), { glyph: "FS" }, { capacity: 20_000, latency: 8, cost: 100, managed: true }, "nosql document firebase"],
  ["gcp-bigtable", "database", "Bigtable", b("Wide-column NoSQL for huge workloads", "NoSQL Wide-column للأحمال الضخمة"), { glyph: "BT" }, { capacity: 30_000, latency: 6, cost: 200 }, "nosql wide column"],
  ["gcp-storage", "database", "Cloud Storage", b("Object storage", "Object storage"), { shape: "bucket", material: M.storage, glyph: "GCS" }, { capacity: 100_000, latency: 20, cost: 25, managed: true }, "object storage bucket"],
  ["gcp-memorystore", "cache", "Memorystore", b("Managed Redis and Memcached", "Redis و Memcached مُدارين"), { glyph: "MS" }, undefined, "redis cache"],
  ["gcp-pubsub", "queue", "Pub/Sub", b("Global messaging and event ingestion", "Messaging واستقبال أحداث عالمي"), { shape: "stream", glyph: "P/S" }, { capacity: 100_000, managed: true }, "pubsub messaging events"],
  ["gcp-cloud-tasks", "queue", "Cloud Tasks", b("Managed task queues", "Task queues مُدارة"), { glyph: "CT" }, { managed: true }, "queue tasks"],
  ["gcp-bigquery", "database", "BigQuery", b("Serverless data warehouse", "Data warehouse من غير سيرفرات"), { shape: "warehouse", material: M.analytics, glyph: "BQ" }, { capacity: 500, latency: 800, cost: 250, managed: true }, "analytics warehouse sql"],
  ["gcp-cloud-armor", "gateway", "Cloud Armor", b("DDoS protection and WAF", "حماية من DDoS و WAF"), { shape: "shield", material: M.security, glyph: "ARM" }, { capacity: 50_000, latency: 2, cost: 20, managed: true }, "security waf ddos"],
]);

/* -------------------------------------------------------------- Azure */

const AZURE = collection("azure", [
  ["azure-vm", "server", "Azure Virtual Machines", b("Virtual machines", "Virtual machines"), { glyph: "VM" }, undefined, "vm compute"],
  ["azure-functions", "server", "Azure Functions", b("Serverless functions", "Serverless functions"), { shape: "function", material: M.fn, glyph: "fn" }, { capacity: 10_000, latency: 45, cost: 30, managed: true }, "serverless faas"],
  ["azure-aks", "server", "Azure Kubernetes Service", b("Managed Kubernetes", "Kubernetes مُدار"), { shape: "container", glyph: "AKS" }, { cost: 75 }, "kubernetes k8s"],
  ["azure-app-service", "server", "Azure App Service", b("Managed web app hosting", "استضافة Web apps مُدارة"), { glyph: "APP" }, { cost: 90 }, "web app paas"],
  ["azure-load-balancer", "loadbalancer", "Azure Load Balancer", b("Layer 4 load balancing", "Load balancing على Layer 4"), { glyph: "LB" }, { managed: true }, "load balancer"],
  ["azure-app-gateway", "gateway", "Azure Application Gateway", b("Layer 7 gateway with WAF", "Gateway على Layer 7 مع WAF"), { glyph: "AGW" }, { capacity: 15_000 }, "gateway waf"],
  ["azure-front-door", "cdn", "Azure Front Door", b("Global CDN and entry point", "CDN عالمي ونقطة دخول"), { glyph: "AFD" }, undefined, "cdn edge global"],
  ["azure-dns", "dns", "Azure DNS", b("Managed DNS", "DNS مُدار"), { glyph: "DNS" }, undefined, "dns"],
  ["azure-sql", "database", "Azure SQL Database", b("Managed SQL Server", "SQL Server مُدار"), { glyph: "SQL" }, undefined, "sql relational"],
  ["azure-cosmos-db", "database", "Azure Cosmos DB", b("Globally distributed NoSQL", "NoSQL موزع عالميًا"), { glyph: "COS" }, { capacity: 30_000, latency: 6, cost: 180, managed: true }, "nosql document global"],
  ["azure-blob", "database", "Azure Blob Storage", b("Object storage", "Object storage"), { shape: "bucket", material: M.storage, glyph: "BLB" }, { capacity: 100_000, latency: 20, cost: 25, managed: true }, "object storage blob"],
  ["azure-redis", "cache", "Azure Cache for Redis", b("Managed Redis", "Redis مُدار"), { glyph: "RED" }, undefined, "redis cache"],
  ["azure-service-bus", "queue", "Azure Service Bus", b("Enterprise message broker", "Message broker للشركات"), { glyph: "SB" }, { managed: true }, "queue broker"],
  ["azure-event-hubs", "queue", "Azure Event Hubs", b("Big-data event streaming", "Event streaming للداتا الكبيرة"), { shape: "stream", glyph: "EH" }, { capacity: 100_000, latency: 5 }, "stream kafka events"],
  ["azure-apim", "gateway", "Azure API Management", b("Publish and secure APIs", "انشر وأمّن الـ APIs"), { glyph: "APIM" }, { capacity: 10_000, cost: 50 }, "api management gateway"],
]);

/* ---------------------------------------------------------- Cloudflare */

const CLOUDFLARE = collection("cloudflare", [
  ["cf-workers", "server", "Cloudflare Workers", b("Serverless code at the edge", "كود Serverless على الـ Edge"), { shape: "function", material: M.fn, glyph: "W" }, { capacity: 50_000, latency: 5, cost: 25, managed: true }, "serverless edge functions"],
  ["cf-cdn", "cdn", "Cloudflare CDN", b("Global cache in 300+ cities", "Cache عالمي في أكتر من 300 مدينة"), { glyph: "CDN" }, undefined, "cdn edge cache"],
  ["cf-pages", "cdn", "Cloudflare Pages", b("Static sites served from the edge", "مواقع Static من الـ Edge"), { glyph: "PG" }, { cost: 0 }, "static hosting jamstack"],
  ["cf-dns", "dns", "Cloudflare DNS", b("Fast authoritative DNS", "DNS سريع"), { glyph: "DNS" }, undefined, "dns"],
  ["cf-load-balancing", "loadbalancer", "Cloudflare Load Balancing", b("Global load balancing with health checks", "Load balancing عالمي مع Health checks"), { glyph: "LB" }, { capacity: 100_000, managed: true }, "load balancer"],
  ["cf-d1", "database", "Cloudflare D1", b("Serverless SQLite database", "داتابيز SQLite من غير سيرفرات"), { glyph: "D1" }, { capacity: 2_000, latency: 10, cost: 20, managed: true }, "sqlite sql serverless"],
  ["cf-kv", "cache", "Workers KV", b("Global low-latency key-value store", "Key-value عالمي وسريع"), { glyph: "KV" }, { managed: true }, "key value cache"],
  ["cf-r2", "database", "Cloudflare R2", b("Object storage with no egress fees", "Object storage من غير رسوم Egress"), { shape: "bucket", material: M.storage, glyph: "R2" }, { capacity: 100_000, latency: 20, cost: 15, managed: true }, "object storage s3 bucket"],
  ["cf-durable-objects", "database", "Durable Objects", b("Stateful, strongly consistent objects", "Objects ليها State و Consistency قوية"), { glyph: "DO" }, { capacity: 5_000, latency: 5, cost: 30, managed: true }, "state websocket coordination"],
  ["cf-queues", "queue", "Cloudflare Queues", b("Message queues for Workers", "Message queues للـ Workers"), { glyph: "Q" }, { managed: true }, "queue messages"],
  ["cf-hyperdrive", "cache", "Hyperdrive", b("Speeds up access to your database", "بيسرّع الوصول للداتابيز بتاعتك"), { glyph: "HD" }, { managed: true }, "database pooling cache"],
  ["cf-waf", "gateway", "Cloudflare WAF", b("Firewall and DDoS protection", "Firewall وحماية من DDoS"), { shape: "shield", material: M.security, glyph: "WAF" }, { capacity: 100_000, latency: 1, cost: 20, managed: true }, "security firewall ddos"],
]);

export const LIBRARY: LibraryItem[] = [...BASE, ...GENERIC_EXTRA, ...OSS, ...AWS, ...GCP, ...AZURE, ...CLOUDFLARE];

const BY_ID = new Map(LIBRARY.map((i) => [i.id, i]));

export const getItem = (id: string | undefined): LibraryItem | undefined => (id ? BY_ID.get(id) : undefined);

/** The palette everyone starts with. */
export const DEFAULT_PALETTE: string[] = [...PALETTE_ORDER];

/** Library item a node was made from (generic ones use the kind as id). */
export const itemOf = (n: Pick<LabNode, "kind" | "variant">): LibraryItem => {
  const v = getItem(n.variant);
  return v && v.kind === n.kind ? v : BY_ID.get(n.kind)!;
};

/** Simulation spec of a node: its kind's spec with the item's overrides. */
export function nodeSpec(n: Pick<LabNode, "kind" | "variant">): KindSpec {
  const base = CATALOG[n.kind];
  const v = getItem(n.variant);
  return v && v.kind === n.kind && v.spec ? { ...base, ...v.spec } : base;
}

/** Case- and accent-insensitive search over name, provider, kind and keywords. */
export function searchLibrary(query: string, items: LibraryItem[] = LIBRARY): LibraryItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items.filter((i) => {
    const p = PROVIDERS.find((x) => x.id === i.provider)!;
    const hay = [i.id, i.name.en, i.name.ar, i.blurb.en, i.blurb.ar, i.kind, CATALOG[i.kind].name.en, p.name.en, p.name.ar, i.keywords ?? ""]
      .join(" ")
      .toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** Keeps only known ids, without duplicates. */
export const cleanPalette = (ids: unknown): string[] =>
  Array.isArray(ids) ? [...new Set(ids.filter((x): x is string => typeof x === "string" && BY_ID.has(x)))].slice(0, 120) : [];
