import { relations } from "drizzle-orm/relations";
import { tenants, auditLogs, users, classes, employees, examinations, academicSessions, feePayments, students, feeStructures, feeReceipts, announcements, employeeAttendance, homework, sections, subjects, guardians, roles, refreshTokens, studentEnrollments, teacherProfiles, studentAttendance, marks, reportCards, notifications, rolePermissions, permissions, userRoles, studentGuardians } from "./schema";

export const auditLogsRelations = relations(auditLogs, ({one}) => ({
	tenant: one(tenants, {
		fields: [auditLogs.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [auditLogs.userId],
		references: [users.id]
	}),
}));

export const tenantsRelations = relations(tenants, ({many}) => ({
	auditLogs: many(auditLogs),
	classes: many(classes),
	employees: many(employees),
	examinations: many(examinations),
	feePayments: many(feePayments),
	feeStructures: many(feeStructures),
	feeReceipts: many(feeReceipts),
	academicSessions: many(academicSessions),
	announcements: many(announcements),
	employeeAttendances: many(employeeAttendance),
	homework: many(homework),
	guardians: many(guardians),
	users: many(users),
	roles: many(roles),
	sections: many(sections),
	students: many(students),
	subjects: many(subjects),
	studentEnrollments: many(studentEnrollments),
	studentAttendances: many(studentAttendance),
	marks: many(marks),
	reportCards: many(reportCards),
	notifications: many(notifications),
	userRoles: many(userRoles),
	studentGuardians: many(studentGuardians),
}));

export const usersRelations = relations(users, ({one, many}) => ({
	auditLogs: many(auditLogs),
	employees: many(employees),
	feePayments: many(feePayments),
	announcements: many(announcements),
	employeeAttendances: many(employeeAttendance),
	guardians: many(guardians),
	tenant: one(tenants, {
		fields: [users.tenantId],
		references: [tenants.id]
	}),
	students: many(students),
	refreshTokens: many(refreshTokens),
	studentAttendances: many(studentAttendance),
	notifications: many(notifications),
	userRoles: many(userRoles),
}));

export const classesRelations = relations(classes, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [classes.tenantId],
		references: [tenants.id]
	}),
	feeStructures: many(feeStructures),
	homework: many(homework),
	sections: many(sections),
	studentEnrollments: many(studentEnrollments),
}));

export const employeesRelations = relations(employees, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [employees.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [employees.userId],
		references: [users.id]
	}),
	employeeAttendances: many(employeeAttendance),
	homework: many(homework),
	teacherProfiles: many(teacherProfiles),
}));

export const examinationsRelations = relations(examinations, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [examinations.tenantId],
		references: [tenants.id]
	}),
	academicSession: one(academicSessions, {
		fields: [examinations.academicSessionId],
		references: [academicSessions.id]
	}),
	marks: many(marks),
	reportCards: many(reportCards),
}));

export const academicSessionsRelations = relations(academicSessions, ({one, many}) => ({
	examinations: many(examinations),
	feeStructures: many(feeStructures),
	tenant: one(tenants, {
		fields: [academicSessions.tenantId],
		references: [tenants.id]
	}),
	homework: many(homework),
	sections: many(sections),
	studentEnrollments: many(studentEnrollments),
}));

export const feePaymentsRelations = relations(feePayments, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [feePayments.tenantId],
		references: [tenants.id]
	}),
	student: one(students, {
		fields: [feePayments.studentId],
		references: [students.id]
	}),
	feeStructure: one(feeStructures, {
		fields: [feePayments.feeStructureId],
		references: [feeStructures.id]
	}),
	user: one(users, {
		fields: [feePayments.receivedBy],
		references: [users.id]
	}),
	feeReceipts: many(feeReceipts),
}));

export const studentsRelations = relations(students, ({one, many}) => ({
	feePayments: many(feePayments),
	tenant: one(tenants, {
		fields: [students.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [students.userId],
		references: [users.id]
	}),
	studentEnrollments: many(studentEnrollments),
	marks: many(marks),
	reportCards: many(reportCards),
	studentGuardians: many(studentGuardians),
}));

export const feeStructuresRelations = relations(feeStructures, ({one, many}) => ({
	feePayments: many(feePayments),
	tenant: one(tenants, {
		fields: [feeStructures.tenantId],
		references: [tenants.id]
	}),
	academicSession: one(academicSessions, {
		fields: [feeStructures.academicSessionId],
		references: [academicSessions.id]
	}),
	class: one(classes, {
		fields: [feeStructures.classId],
		references: [classes.id]
	}),
}));

export const feeReceiptsRelations = relations(feeReceipts, ({one}) => ({
	tenant: one(tenants, {
		fields: [feeReceipts.tenantId],
		references: [tenants.id]
	}),
	feePayment: one(feePayments, {
		fields: [feeReceipts.paymentId],
		references: [feePayments.id]
	}),
}));

export const announcementsRelations = relations(announcements, ({one}) => ({
	tenant: one(tenants, {
		fields: [announcements.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [announcements.publishedBy],
		references: [users.id]
	}),
}));

export const employeeAttendanceRelations = relations(employeeAttendance, ({one}) => ({
	tenant: one(tenants, {
		fields: [employeeAttendance.tenantId],
		references: [tenants.id]
	}),
	employee: one(employees, {
		fields: [employeeAttendance.employeeId],
		references: [employees.id]
	}),
	user: one(users, {
		fields: [employeeAttendance.markedBy],
		references: [users.id]
	}),
}));

export const homeworkRelations = relations(homework, ({one}) => ({
	tenant: one(tenants, {
		fields: [homework.tenantId],
		references: [tenants.id]
	}),
	academicSession: one(academicSessions, {
		fields: [homework.academicSessionId],
		references: [academicSessions.id]
	}),
	class: one(classes, {
		fields: [homework.classId],
		references: [classes.id]
	}),
	section: one(sections, {
		fields: [homework.sectionId],
		references: [sections.id]
	}),
	subject: one(subjects, {
		fields: [homework.subjectId],
		references: [subjects.id]
	}),
	employee: one(employees, {
		fields: [homework.assignedBy],
		references: [employees.id]
	}),
}));

export const sectionsRelations = relations(sections, ({one, many}) => ({
	homework: many(homework),
	tenant: one(tenants, {
		fields: [sections.tenantId],
		references: [tenants.id]
	}),
	class: one(classes, {
		fields: [sections.classId],
		references: [classes.id]
	}),
	academicSession: one(academicSessions, {
		fields: [sections.academicSessionId],
		references: [academicSessions.id]
	}),
	studentEnrollments: many(studentEnrollments),
}));

export const subjectsRelations = relations(subjects, ({one, many}) => ({
	homework: many(homework),
	tenant: one(tenants, {
		fields: [subjects.tenantId],
		references: [tenants.id]
	}),
	marks: many(marks),
}));

export const guardiansRelations = relations(guardians, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [guardians.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [guardians.userId],
		references: [users.id]
	}),
	studentGuardians: many(studentGuardians),
}));

export const rolesRelations = relations(roles, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [roles.tenantId],
		references: [tenants.id]
	}),
	rolePermissions: many(rolePermissions),
	userRoles: many(userRoles),
}));

export const refreshTokensRelations = relations(refreshTokens, ({one}) => ({
	user: one(users, {
		fields: [refreshTokens.userId],
		references: [users.id]
	}),
}));

export const studentEnrollmentsRelations = relations(studentEnrollments, ({one, many}) => ({
	tenant: one(tenants, {
		fields: [studentEnrollments.tenantId],
		references: [tenants.id]
	}),
	student: one(students, {
		fields: [studentEnrollments.studentId],
		references: [students.id]
	}),
	academicSession: one(academicSessions, {
		fields: [studentEnrollments.academicSessionId],
		references: [academicSessions.id]
	}),
	class: one(classes, {
		fields: [studentEnrollments.classId],
		references: [classes.id]
	}),
	section: one(sections, {
		fields: [studentEnrollments.sectionId],
		references: [sections.id]
	}),
	studentAttendances: many(studentAttendance),
}));

export const teacherProfilesRelations = relations(teacherProfiles, ({one}) => ({
	employee: one(employees, {
		fields: [teacherProfiles.employeeId],
		references: [employees.id]
	}),
}));

export const studentAttendanceRelations = relations(studentAttendance, ({one}) => ({
	tenant: one(tenants, {
		fields: [studentAttendance.tenantId],
		references: [tenants.id]
	}),
	studentEnrollment: one(studentEnrollments, {
		fields: [studentAttendance.enrollmentId],
		references: [studentEnrollments.id]
	}),
	user: one(users, {
		fields: [studentAttendance.markedBy],
		references: [users.id]
	}),
}));

export const marksRelations = relations(marks, ({one}) => ({
	tenant: one(tenants, {
		fields: [marks.tenantId],
		references: [tenants.id]
	}),
	examination: one(examinations, {
		fields: [marks.examinationId],
		references: [examinations.id]
	}),
	student: one(students, {
		fields: [marks.studentId],
		references: [students.id]
	}),
	subject: one(subjects, {
		fields: [marks.subjectId],
		references: [subjects.id]
	}),
}));

export const reportCardsRelations = relations(reportCards, ({one}) => ({
	tenant: one(tenants, {
		fields: [reportCards.tenantId],
		references: [tenants.id]
	}),
	examination: one(examinations, {
		fields: [reportCards.examinationId],
		references: [examinations.id]
	}),
	student: one(students, {
		fields: [reportCards.studentId],
		references: [students.id]
	}),
}));

export const notificationsRelations = relations(notifications, ({one}) => ({
	tenant: one(tenants, {
		fields: [notifications.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [notifications.userId],
		references: [users.id]
	}),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({one}) => ({
	role: one(roles, {
		fields: [rolePermissions.roleId],
		references: [roles.id]
	}),
	permission: one(permissions, {
		fields: [rolePermissions.permissionId],
		references: [permissions.id]
	}),
}));

export const permissionsRelations = relations(permissions, ({many}) => ({
	rolePermissions: many(rolePermissions),
}));

export const userRolesRelations = relations(userRoles, ({one}) => ({
	tenant: one(tenants, {
		fields: [userRoles.tenantId],
		references: [tenants.id]
	}),
	user: one(users, {
		fields: [userRoles.userId],
		references: [users.id]
	}),
	role: one(roles, {
		fields: [userRoles.roleId],
		references: [roles.id]
	}),
}));

export const studentGuardiansRelations = relations(studentGuardians, ({one}) => ({
	tenant: one(tenants, {
		fields: [studentGuardians.tenantId],
		references: [tenants.id]
	}),
	student: one(students, {
		fields: [studentGuardians.studentId],
		references: [students.id]
	}),
	guardian: one(guardians, {
		fields: [studentGuardians.guardianId],
		references: [guardians.id]
	}),
}));