export const defaultPermissions = [
    { name: "student:create", resource: "student", action: "create" },
    { name: "student:read", resource: "student", action: "read" },
    { name: "student:update", resource: "student", action: "update" },
    { name: "student:delete", resource: "student", action: "delete" },

    { name: "teacher:create", resource: "teacher", action: "create" },
    { name: "teacher:read", resource: "teacher", action: "read" },
    { name: "teacher:update", resource: "teacher", action: "update" },
    { name: "teacher:delete", resource: "teacher", action: "delete" },

    { name: "class:create", resource: "class", action: "create" },
    { name: "class:read", resource: "class", action: "read" },
    { name: "class:update", resource: "class", action: "update" },
    { name: "class:delete", resource: "class", action: "delete" },

    { name: "fee:create", resource: "fee", action: "create" },
    { name: "fee:read", resource: "fee", action: "read" },
    { name: "fee:update", resource: "fee", action: "update" },
    { name: "fee:delete", resource: "fee", action: "delete" },
    { name: "fee:collect", resource: "fee", action: "collect" },

    { name: "attendance:create", resource: "attendance", action: "create" },
    { name: "attendance:read", resource: "attendance", action: "read" },
    { name: "attendance:update", resource: "attendance", action: "update" },

    { name: "exam:create", resource: "exam", action: "create" },
    { name: "exam:read", resource: "exam", action: "read" },
    { name: "exam:update", resource: "exam", action: "update" },
    { name: "exam:delete", resource: "exam", action: "delete" },

    { name: "homework:create", resource: "homework", action: "create" },
    { name: "homework:read", resource: "homework", action: "read" },
    { name: "homework:update", resource: "homework", action: "update" },
    { name: "homework:delete", resource: "homework", action: "delete" },

    { name: "timetable:create", resource: "timetable", action: "create" },
    { name: "timetable:read", resource: "timetable", action: "read" },
    { name: "timetable:update", resource: "timetable", action: "update" },
    { name: "timetable:delete", resource: "timetable", action: "delete" },

    // School branding: granted only to SCHOOL_OWNER via the default
    // permission set. Never granted to ACCOUNTANT.
    { name: "school:update", resource: "school", action: "update" },

    // Finance / accounting. SCHOOL_OWNER receives the full set via the
    // default permission set; ACCOUNTANT receives read/create only via
    // the provisioning script. Never granted to unrelated roles.
    { name: "finance:read", resource: "finance", action: "read" },
    { name: "finance:create", resource: "finance", action: "create" },
    { name: "finance:update", resource: "finance", action: "update" },
    { name: "finance:delete", resource: "finance", action: "delete" },
    { name: "finance:approve", resource: "finance", action: "approve" },
    { name: "finance:manage", resource: "finance", action: "manage" },
] as const;