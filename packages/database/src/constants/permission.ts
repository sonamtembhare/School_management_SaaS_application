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

    { name: "attendance:create", resource: "attendance", action: "create" },
    { name: "attendance:read", resource: "attendance", action: "read" },
    { name: "attendance:update", resource: "attendance", action: "update" },

    { name: "exam:create", resource: "exam", action: "create" },
    { name: "exam:read", resource: "exam", action: "read" },
    { name: "exam:update", resource: "exam", action: "update" },
] as const;