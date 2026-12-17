
import { getDatabase } from "../database/database.js"

type MaintenanceStatusData = {
    id: number
    name: string
}

function ensureMaintenanceStatusesTable() {
    const db = getDatabase()

    db.exec(`
        CREATE TABLE IF NOT EXISTS maintenance_statuses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL COLLATE NOCASE UNIQUE
        )
    `)
}

function validateMaintenanceStatus(name: string) {
    const trimmedName = String(name ?? "").trim()

    if (!trimmedName) {
        return {
            success: false as const,
            message: "اسم حالة الصيانة مطلوب"
        }
    }

    return {
        success: true as const,
        data: trimmedName
    }
}

export function getAllMaintenanceStatuses(
    page = 1,
    limit = 10,
    searchTerm = ""
) {
    try {
        ensureMaintenanceStatusesTable()

        const db = getDatabase()

        const safePage = Math.max(1, Math.floor(Number(page) || 1))
        const safeLimit = Math.max(1, Math.floor(Number(limit) || 10))
        const offset = (safePage - 1) * safeLimit
        const search = String(searchTerm ?? "").trim()

        const whereClause = search ? "WHERE name LIKE ?" : ""
        const params = search ? [`%${search}%`] : []

        const countResult = db.prepare(`
            SELECT COUNT(*) as total
            FROM maintenance_statuses
            ${whereClause}
        `).get(...params) as { total: number }

        const total = countResult.total
        const totalPages = Math.ceil(total / safeLimit)

        const statuses = db.prepare(`
            SELECT id, name
            FROM maintenance_statuses
            ${whereClause}
            ORDER BY name ASC
            LIMIT ? OFFSET ?
        `).all(...params, safeLimit, offset) as MaintenanceStatusData[]

        return {
            success: true,
            data: statuses,
            total,
            currentPage: safePage,
            totalPages
        }
    } catch {
        return {
            success: false,
            data: [],
            total: 0,
            currentPage: page,
            totalPages: 0,
            message: "حدث خطأ أثناء تحميل حالات الصيانة"
        }
    }
}

export function createMaintenanceStatus(name: string) {
    try {
        ensureMaintenanceStatusesTable()

        const validation = validateMaintenanceStatus(name)

        if (!validation.success) {
            return validation
        }

        const db = getDatabase()

        const existing = db.prepare(`
            SELECT id
            FROM maintenance_statuses
            WHERE name = ?
        `).get(validation.data)

        if (existing) {
            return {
                success: false,
                message: "حالة الصيانة موجودة بالفعل"
            }
        }

        const result = db.prepare(`
            INSERT INTO maintenance_statuses (name)
            VALUES (?)
        `).run(validation.data)

        const id = Number(result.lastInsertRowid)

        return {
            success: true,
            data: {
                id,
                name: validation.data
            }
        }
    } catch {
        return {
            success: false,
            message: "حدث خطأ أثناء إضافة حالة الصيانة"
        }
    }
}

export function deleteMaintenanceStatus(id: number) {
    try {
        ensureMaintenanceStatusesTable()

        const statusId = Number(id)

        if (!Number.isInteger(statusId) || statusId <= 0) {
            return {
                success: false,
                message: "رقم حالة الصيانة غير صحيح"
            }
        }

        const db = getDatabase()

        const result = db.prepare(`
            DELETE FROM maintenance_statuses
            WHERE id = ?
        `).run(statusId)

        if (result.changes === 0) {
            return {
                success: false,
                message: "حالة الصيانة غير موجودة"
            }
        }

        return {
            success: true,
            data: statusId
        }
    } catch {
        return {
            success: false,
            message: "حدث خطأ أثناء حذف حالة الصيانة"
        }
    }
}

export function updateMaintenanceStatus(id: number, name: string) {
    try {
        ensureMaintenanceStatusesTable()

        const statusId = Number(id)

        if (!Number.isInteger(statusId) || statusId <= 0) {
            return {
                success: false,
                message: "رقم حالة الصيانة غير صحيح"
            }
        }

        const validation = validateMaintenanceStatus(name)

        if (!validation.success) {
            return validation
        }

        const db = getDatabase()

        const existingStatus = db.prepare(`
            SELECT id
            FROM maintenance_statuses
            WHERE id = ?
        `).get(statusId)

        if (!existingStatus) {
            return {
                success: false,
                message: "حالة الصيانة غير موجودة"
            }
        }

        const duplicate = db.prepare(`
            SELECT id
            FROM maintenance_statuses
            WHERE name = ? AND id != ?
        `).get(validation.data, statusId)

        if (duplicate) {
            return {
                success: false,
                message: "اسم حالة الصيانة مستخدم بالفعل"
            }
        }

        db.prepare(`
            UPDATE maintenance_statuses
            SET name = ?
            WHERE id = ?
        `).run(validation.data, statusId)

        return {
            success: true,
            data: {
                id: statusId,
                name: validation.data
            }
        }
    } catch {
        return {
            success: false,
            message: "حدث خطأ أثناء تعديل حالة الصيانة"
        }
    }
}

export function getMaintenanceStatus(id: number) {
    try {
        ensureMaintenanceStatusesTable()

        const statusId = Number(id)

        if (!Number.isInteger(statusId) || statusId <= 0) {
            return {
                success: false,
                message: "رقم حالة الصيانة غير صحيح"
            }
        }

        const db = getDatabase()

        const status = db.prepare(`
            SELECT id, name
            FROM maintenance_statuses
            WHERE id = ?
        `).get(statusId) as MaintenanceStatusData | undefined

        if (!status) {
            return {
                success: false,
                message: "حالة الصيانة غير موجودة"
            }
        }

        return {
            success: true,
            data: status
        }
    } catch {
        return {
            success: false,
            message: "حدث خطأ أثناء تحميل حالة الصيانة"
        }
    }
}
