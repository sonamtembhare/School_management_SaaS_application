import { pgTable, foreignKey, uuid, varchar, jsonb, text, timestamp, unique, integer, date, boolean, numeric, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const auditLogs = pgTable("audit_logs", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	userId: uuid("user_id"),
	action: varchar({ length: 100 }).notNull(),
	resource: varchar({ length: 100 }).notNull(),
	resourceId: varchar("resource_id", { length: 255 }),
	oldValues: jsonb("old_values"),
	newValues: jsonb("new_values"),
	ipAddress: varchar("ip_address", { length: 50 }),
	userAgent: text("user_agent"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "audit_logs_tenant_id_tenants_id_fk"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "audit_logs_user_id_users_id_fk"
		}).onDelete("set null"),
]);

export const classes = pgTable("classes", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	numericValue: integer("numeric_value"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "classes_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	unique("classes_tenant_id_name_unique").on(table.tenantId, table.name),
]);

export const employees = pgTable("employees", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id"),
	employeeNumber: varchar("employee_number", { length: 50 }).notNull(),
	firstName: varchar("first_name", { length: 100 }).notNull(),
	lastName: varchar("last_name", { length: 100 }),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 20 }).notNull(),
	designation: varchar({ length: 100 }).notNull(),
	joiningDate: date("joining_date").notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "employees_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "employees_user_id_users_id_fk"
		}).onDelete("set null"),
]);

export const examinations = pgTable("examinations", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	academicSessionId: uuid("academic_session_id").notNull(),
	name: varchar({ length: 150 }).notNull(),
	description: text(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date").notNull(),
	status: varchar({ length: 30 }).default('upcoming').notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "examinations_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.academicSessionId],
			foreignColumns: [academicSessions.id],
			name: "examinations_academic_session_id_academic_sessions_id_fk"
		}),
]);

export const feePayments = pgTable("fee_payments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	studentId: uuid("student_id").notNull(),
	feeStructureId: uuid("fee_structure_id").notNull(),
	amount: numeric({ precision: 10, scale:  2 }).notNull(),
	paymentMethod: varchar("payment_method", { length: 50 }).notNull(),
	transactionReference: varchar("transaction_reference", { length: 255 }),
	paymentDate: date("payment_date").notNull(),
	status: varchar({ length: 30 }).default('pending').notNull(),
	remarks: text(),
	receivedBy: uuid("received_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "fee_payments_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.studentId],
			foreignColumns: [students.id],
			name: "fee_payments_student_id_students_id_fk"
		}),
	foreignKey({
			columns: [table.feeStructureId],
			foreignColumns: [feeStructures.id],
			name: "fee_payments_fee_structure_id_fee_structures_id_fk"
		}),
	foreignKey({
			columns: [table.receivedBy],
			foreignColumns: [users.id],
			name: "fee_payments_received_by_users_id_fk"
		}),
]);

export const feeStructures = pgTable("fee_structures", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	academicSessionId: uuid("academic_session_id").notNull(),
	classId: uuid("class_id").notNull(),
	feeName: varchar("fee_name", { length: 150 }).notNull(),
	description: text(),
	amount: numeric({ precision: 10, scale:  2 }).notNull(),
	dueDate: date("due_date"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "fee_structures_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.academicSessionId],
			foreignColumns: [academicSessions.id],
			name: "fee_structures_academic_session_id_academic_sessions_id_fk"
		}),
	foreignKey({
			columns: [table.classId],
			foreignColumns: [classes.id],
			name: "fee_structures_class_id_classes_id_fk"
		}),
]);

export const feeReceipts = pgTable("fee_receipts", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	paymentId: uuid("payment_id").notNull(),
	receiptNumber: varchar("receipt_number", { length: 100 }).notNull(),
	receiptUrl: text("receipt_url"),
	issuedAt: timestamp("issued_at", { mode: 'string' }).defaultNow().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "fee_receipts_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.paymentId],
			foreignColumns: [feePayments.id],
			name: "fee_receipts_payment_id_fee_payments_id_fk"
		}).onDelete("cascade"),
	unique("fee_receipts_payment_id_unique").on(table.paymentId),
	unique("fee_receipts_tenant_id_receipt_number_unique").on(table.tenantId, table.receiptNumber),
]);

export const academicSessions = pgTable("academic_sessions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 100 }).notNull(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date").notNull(),
	isCurrent: boolean("is_current").default(false).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "academic_sessions_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	unique("academic_sessions_tenant_id_name_unique").on(table.tenantId, table.name),
]);

export const announcements = pgTable("announcements", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	title: varchar({ length: 255 }).notNull(),
	content: text().notNull(),
	targetAudience: varchar("target_audience", { length: 50 }).default('all').notNull(),
	publishedBy: uuid("published_by").notNull(),
	publishedAt: timestamp("published_at", { mode: 'string' }),
	expiresAt: timestamp("expires_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "announcements_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.publishedBy],
			foreignColumns: [users.id],
			name: "announcements_published_by_users_id_fk"
		}),
]);

export const employeeAttendance = pgTable("employee_attendance", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	employeeId: uuid("employee_id").notNull(),
	attendanceDate: date("attendance_date").notNull(),
	status: varchar({ length: 20 }).notNull(),
	checkIn: timestamp("check_in", { mode: 'string' }),
	checkOut: timestamp("check_out", { mode: 'string' }),
	remarks: text(),
	markedBy: uuid("marked_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "employee_attendance_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.employeeId],
			foreignColumns: [employees.id],
			name: "employee_attendance_employee_id_employees_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.markedBy],
			foreignColumns: [users.id],
			name: "employee_attendance_marked_by_users_id_fk"
		}),
	unique("employee_attendance_employee_id_attendance_date_unique").on(table.employeeId, table.attendanceDate),
]);

export const homework = pgTable("homework", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	academicSessionId: uuid("academic_session_id").notNull(),
	classId: uuid("class_id").notNull(),
	sectionId: uuid("section_id").notNull(),
	subjectId: uuid("subject_id").notNull(),
	assignedBy: uuid("assigned_by").notNull(),
	title: varchar({ length: 255 }).notNull(),
	description: text(),
	assignedDate: date("assigned_date").notNull(),
	dueDate: date("due_date").notNull(),
	attachmentUrl: text("attachment_url"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "homework_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.academicSessionId],
			foreignColumns: [academicSessions.id],
			name: "homework_academic_session_id_academic_sessions_id_fk"
		}),
	foreignKey({
			columns: [table.classId],
			foreignColumns: [classes.id],
			name: "homework_class_id_classes_id_fk"
		}),
	foreignKey({
			columns: [table.sectionId],
			foreignColumns: [sections.id],
			name: "homework_section_id_sections_id_fk"
		}),
	foreignKey({
			columns: [table.subjectId],
			foreignColumns: [subjects.id],
			name: "homework_subject_id_subjects_id_fk"
		}),
	foreignKey({
			columns: [table.assignedBy],
			foreignColumns: [employees.id],
			name: "homework_assigned_by_employees_id_fk"
		}),
]);

export const guardians = pgTable("guardians", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id"),
	name: varchar({ length: 255 }).notNull(),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 20 }).notNull(),
	alternatePhone: varchar("alternate_phone", { length: 20 }),
	occupation: varchar({ length: 150 }),
	address: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "guardians_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "guardians_user_id_users_id_fk"
		}).onDelete("set null"),
]);

export const tenants = pgTable("tenants", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	schoolName: varchar("school_name", { length: 255 }).notNull(),
	slug: varchar({ length: 100 }).notNull(),
	email: varchar({ length: 255 }).notNull(),
	phone: varchar({ length: 20 }),
	address: text(),
	city: varchar({ length: 100 }),
	state: varchar({ length: 100 }),
	pincode: varchar({ length: 10 }),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("tenants_slug_unique").on(table.slug),
	unique("tenants_email_unique").on(table.email),
]);

export const users = pgTable("users", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	name: varchar({ length: 255 }).notNull(),
	email: varchar({ length: 255 }).notNull(),
	passwordHash: varchar("password_hash", { length: 255 }).notNull(),
	phone: varchar({ length: 20 }),
	isActive: boolean("is_active").default(true).notNull(),
	emailVerified: boolean("email_verified").default(false).notNull(),
	lastLoginAt: timestamp("last_login_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "users_tenant_id_tenants_id_fk"
		}),
	unique("users_email_unique").on(table.email),
]);

export const roles = pgTable("roles", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id"),
	name: varchar({ length: 100 }).notNull(),
	description: text(),
	isSystemRole: boolean("is_system_role").default(false).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "roles_tenant_id_tenants_id_fk"
		}),
	unique("roles_tenant_id_name_unique").on(table.tenantId, table.name),
]);

export const sections = pgTable("sections", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	classId: uuid("class_id").notNull(),
	academicSessionId: uuid("academic_session_id").notNull(),
	name: varchar({ length: 50 }).notNull(),
	capacity: integer().default(40).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "sections_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.classId],
			foreignColumns: [classes.id],
			name: "sections_class_id_classes_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.academicSessionId],
			foreignColumns: [academicSessions.id],
			name: "sections_academic_session_id_academic_sessions_id_fk"
		}).onDelete("cascade"),
	unique("sections_tenant_id_class_id_academic_session_id_name_unique").on(table.tenantId, table.name, table.classId, table.academicSessionId),
]);

export const students = pgTable("students", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id"),
	admissionNumber: varchar("admission_number", { length: 50 }).notNull(),
	firstName: varchar("first_name", { length: 100 }).notNull(),
	lastName: varchar("last_name", { length: 100 }),
	dateOfBirth: date("date_of_birth"),
	gender: varchar({ length: 20 }),
	bloodGroup: varchar("blood_group", { length: 10 }),
	address: text(),
	admissionDate: date("admission_date").notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "students_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "students_user_id_users_id_fk"
		}).onDelete("set null"),
	unique("students_tenant_id_admission_number_unique").on(table.tenantId, table.admissionNumber),
]);

export const subjects = pgTable("subjects", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	name: varchar({ length: 150 }).notNull(),
	code: varchar({ length: 50 }),
	description: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "subjects_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	unique("subjects_tenant_id_name_unique").on(table.tenantId, table.name),
]);

export const permissions = pgTable("permissions", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	name: varchar({ length: 150 }).notNull(),
	resource: varchar({ length: 100 }).notNull(),
	action: varchar({ length: 50 }).notNull(),
	description: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	unique("permissions_name_unique").on(table.name),
]);

export const refreshTokens = pgTable("refresh_tokens", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	userId: uuid("user_id").notNull(),
	tokenHash: varchar("token_hash", { length: 255 }).notNull(),
	expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(),
	revokedAt: timestamp("revoked_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "refresh_tokens_user_id_users_id_fk"
		}).onDelete("cascade"),
	unique("refresh_tokens_token_hash_unique").on(table.tokenHash),
]);

export const studentEnrollments = pgTable("student_enrollments", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	studentId: uuid("student_id").notNull(),
	academicSessionId: uuid("academic_session_id").notNull(),
	classId: uuid("class_id").notNull(),
	sectionId: uuid("section_id").notNull(),
	rollNumber: integer("roll_number"),
	enrollmentDate: date("enrollment_date").notNull(),
	status: varchar({ length: 30 }).default('active').notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "student_enrollments_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.studentId],
			foreignColumns: [students.id],
			name: "student_enrollments_student_id_students_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.academicSessionId],
			foreignColumns: [academicSessions.id],
			name: "student_enrollments_academic_session_id_academic_sessions_id_fk"
		}),
	foreignKey({
			columns: [table.classId],
			foreignColumns: [classes.id],
			name: "student_enrollments_class_id_classes_id_fk"
		}),
	foreignKey({
			columns: [table.sectionId],
			foreignColumns: [sections.id],
			name: "student_enrollments_section_id_sections_id_fk"
		}),
	unique("student_enrollments_tenant_id_student_id_academic_session_id_un").on(table.tenantId, table.studentId, table.academicSessionId),
	unique("student_enrollments_tenant_id_section_id_roll_number_unique").on(table.tenantId, table.sectionId, table.rollNumber),
]);

export const teacherProfiles = pgTable("teacher_profiles", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	employeeId: uuid("employee_id").notNull(),
	qualification: varchar({ length: 255 }),
	specialization: varchar({ length: 255 }),
	experienceYears: integer("experience_years").default(0),
	bio: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.employeeId],
			foreignColumns: [employees.id],
			name: "teacher_profiles_employee_id_employees_id_fk"
		}).onDelete("cascade"),
	unique("teacher_profiles_employee_id_unique").on(table.employeeId),
]);

export const studentAttendance = pgTable("student_attendance", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	enrollmentId: uuid("enrollment_id").notNull(),
	attendanceDate: date("attendance_date").notNull(),
	status: varchar({ length: 20 }).notNull(),
	remarks: text(),
	markedBy: uuid("marked_by"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "student_attendance_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.enrollmentId],
			foreignColumns: [studentEnrollments.id],
			name: "student_attendance_enrollment_id_student_enrollments_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.markedBy],
			foreignColumns: [users.id],
			name: "student_attendance_marked_by_users_id_fk"
		}),
	unique("student_attendance_enrollment_id_attendance_date_unique").on(table.enrollmentId, table.attendanceDate),
]);

export const marks = pgTable("marks", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	examinationId: uuid("examination_id").notNull(),
	studentId: uuid("student_id").notNull(),
	subjectId: uuid("subject_id").notNull(),
	maxMarks: numeric("max_marks", { precision: 6, scale:  2 }).notNull(),
	obtainedMarks: numeric("obtained_marks", { precision: 6, scale:  2 }).notNull(),
	remarks: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "marks_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.examinationId],
			foreignColumns: [examinations.id],
			name: "marks_examination_id_examinations_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.studentId],
			foreignColumns: [students.id],
			name: "marks_student_id_students_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.subjectId],
			foreignColumns: [subjects.id],
			name: "marks_subject_id_subjects_id_fk"
		}),
	unique("marks_examination_id_student_id_subject_id_unique").on(table.subjectId, table.studentId, table.examinationId),
]);

export const reportCards = pgTable("report_cards", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	examinationId: uuid("examination_id").notNull(),
	studentId: uuid("student_id").notNull(),
	totalMarks: integer("total_marks").notNull(),
	obtainedMarks: integer("obtained_marks").notNull(),
	percentage: numeric({ precision: 5, scale:  2 }).notNull(),
	grade: varchar({ length: 10 }),
	result: varchar({ length: 30 }).notNull(),
	remarks: text(),
	publishedAt: timestamp("published_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "report_cards_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.examinationId],
			foreignColumns: [examinations.id],
			name: "report_cards_examination_id_examinations_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.studentId],
			foreignColumns: [students.id],
			name: "report_cards_student_id_students_id_fk"
		}).onDelete("cascade"),
	unique("report_cards_examination_id_student_id_unique").on(table.studentId, table.examinationId),
]);

export const notifications = pgTable("notifications", {
	id: uuid().defaultRandom().primaryKey().notNull(),
	tenantId: uuid("tenant_id").notNull(),
	userId: uuid("user_id").notNull(),
	title: varchar({ length: 255 }).notNull(),
	message: text().notNull(),
	type: varchar({ length: 50 }).notNull(),
	isRead: boolean("is_read").default(false).notNull(),
	readAt: timestamp("read_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "notifications_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notifications_user_id_users_id_fk"
		}).onDelete("cascade"),
]);

export const rolePermissions = pgTable("role_permissions", {
	roleId: uuid("role_id").notNull(),
	permissionId: uuid("permission_id").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.roleId],
			foreignColumns: [roles.id],
			name: "role_permissions_role_id_roles_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.permissionId],
			foreignColumns: [permissions.id],
			name: "role_permissions_permission_id_permissions_id_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.roleId, table.permissionId], name: "role_permissions_role_id_permission_id_pk"}),
]);

export const userRoles = pgTable("user_roles", {
	tenantId: uuid("tenant_id"),
	userId: uuid("user_id").notNull(),
	roleId: uuid("role_id").notNull(),
	assignedAt: timestamp("assigned_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "user_roles_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_roles_user_id_users_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.roleId],
			foreignColumns: [roles.id],
			name: "user_roles_role_id_roles_id_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.roleId], name: "user_roles_user_id_role_id_pk"}),
]);

export const studentGuardians = pgTable("student_guardians", {
	tenantId: uuid("tenant_id").notNull(),
	studentId: uuid("student_id").notNull(),
	guardianId: uuid("guardian_id").notNull(),
	relationship: varchar({ length: 50 }).notNull(),
	isPrimary: boolean("is_primary").default(false).notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [tenants.id],
			name: "student_guardians_tenant_id_tenants_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.studentId],
			foreignColumns: [students.id],
			name: "student_guardians_student_id_students_id_fk"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.guardianId],
			foreignColumns: [guardians.id],
			name: "student_guardians_guardian_id_guardians_id_fk"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.studentId, table.guardianId], name: "student_guardians_student_id_guardian_id_pk"}),
]);
