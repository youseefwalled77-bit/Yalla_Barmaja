import * as schema from "./schema";

export const tables = {
  students: schema.students,
  blockedPhones: schema.blockedPhones,
  studentSessions: schema.studentSessions,
  courses: schema.courses,
  products: schema.products,
  enrollments: schema.enrollments,
  paymentProofs: schema.paymentProofs,
  lessonProgress: schema.lessonProgress,
  orders: schema.orders,
  orderItems: schema.orderItems,
  orderProofs: schema.orderProofs,
  contactMessages: schema.contactMessages,
  studentProjects: schema.studentProjects,
  certificates: schema.certificates,
};

export type Table = keyof typeof tables;
export type Row<K extends Table> = (typeof tables)[K]["$inferSelect"];
export type Insert<K extends Table> = (typeof tables)[K]["$inferInsert"];
export type Filter<K extends Table> = Readonly<Partial<Row<K>>>;
export type Field<K extends Table> = Extract<keyof Row<K>, string>;
export type Conflict = "error" | "ignore" | "merge";
export type ListOptions<K extends Table> = {
  order?: ReadonlyArray<readonly [Field<K>, "asc" | "desc"]>;
  limit?: number;
  before?: { field: Field<K>; value: Date };
  /** Inspect proof metadata without loading the image. */
  includeProofData?: boolean;
};

export interface DataStore {
  list<K extends Table>(table: K, where?: Filter<K>, options?: ListOptions<K>): Promise<Row<K>[]>;
  first<K extends Table>(table: K, where?: Filter<K>, options?: ListOptions<K>): Promise<Row<K> | undefined>;
  insert<K extends Table>(table: K, values: Insert<K> | Insert<K>[], conflict?: Conflict): Promise<Row<K>[]>;
  update<K extends Table>(table: K, where: Filter<K>, changes: Partial<Insert<K>>): Promise<Row<K>[]>;
  remove<K extends Table>(table: K, where: Filter<K>, options?: ListOptions<K>): Promise<void>;
  transaction<T>(work: (tx: DataStore) => Promise<T>): Promise<T>;
  seed<K extends "courses" | "products">(table: K, rows: Insert<K>[]): Promise<void>;
  check(): Promise<void>;
}

export const uniqueFields = {
  students: ["studentPhone"],
  blockedPhones: ["phone"],
  studentSessions: ["tokenHash"],
  courses: ["slug"],
  products: ["slug"],
  enrollments: ["code"],
  paymentProofs: ["enrollmentId"],
  lessonProgress: ["studentId", "courseSlug", "lessonNumber"],
  orders: ["code"],
  orderItems: [],
  orderProofs: ["orderId"],
  contactMessages: [],
  studentProjects: [],
  certificates: ["code"],
} as const satisfies { [K in Table]: readonly Field<K>[] };

export class DuplicateRecord extends Error {
  constructor() { super("Record already exists"); }
}

export function isDuplicate(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if (error instanceof DuplicateRecord) return true;
  const { code, cause } = error as { code?: string; cause?: unknown };
  return code === "23505" || (cause !== error && isDuplicate(cause));
}

export function invalidIdFilter(where: object) {
  return "id" in where && (!Number.isSafeInteger(where.id) || Number(where.id) < 1 || Number(where.id) > 2_147_483_647);
}

export function isProofTable(table: Table): table is "paymentProofs" | "orderProofs" {
  return table === "paymentProofs" || table === "orderProofs";
}
