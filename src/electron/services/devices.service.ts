
import { getDatabase } from "../database/database.js"

type DeviceData = {
    id: number
    name: string
}

type ValidationResult =
    | {
          valid: true
          name: string
      }
    | {
          valid: false
          message: string
      }

type DevicesResponse = {
    success: boolean
    data: DeviceData[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type CreateDeviceResponse = {
    success: boolean
    data?: DeviceData
    message?: string
}

type DeleteDeviceResponse = {
    success: boolean
    data?: number
    message?: string
}

type UpdateDeviceResponse = {
    success: boolean
    data?: DeviceData
    message?: string
}

type GetDeviceResponse = {
    success: boolean
    data?: DeviceData
    message?: string
}

function ensureDevicesTable() {
    const database = getDatabase()

    database.exec(`
        CREATE TABLE IF NOT EXISTS devices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL COLLATE NOCASE UNIQUE
        )
    `)

    return database
}

function validateDevice(name: string): ValidationResult {
    const normalizedName = String(name ?? "").trim()

    if (!normalizedName) {
        return {
            valid: false,
            message: "اسم الجهاز مطلوب"
        }
    }

    return {
        valid: true,
        name: normalizedName
    }
}

export async function getAllDevices(
    page = 1,
    limit = 10,
    searchTerm = ""
): Promise<DevicesResponse> {
    try {
        const database = ensureDevicesTable()
        const safePage = Math.max(1, Math.floor(Number(page) || 1))
        const safeLimit = Math.max(1, Math.floor(Number(limit) || 10))
        const search = String(searchTerm ?? "").trim()
        const searchPattern = `%${search}%`

        const whereClause = search
            ? "WHERE name LIKE ?"
            : ""

        const searchParams = search
            ? [searchPattern]
            : []

        const totalResult = database.prepare(`
            SELECT COUNT(*) AS total
            FROM devices
            ${whereClause}
        `).get(...searchParams) as { total: number }

        const total = totalResult.total
        const totalPages = Math.ceil(total / safeLimit)
        const currentPage = Math.min(safePage, Math.max(totalPages, 1))
        const offset = (currentPage - 1) * safeLimit

        const devices = database.prepare(`
            SELECT id, name
            FROM devices
            ${whereClause}
            ORDER BY name ASC
            LIMIT ? OFFSET ?
        `).all(...searchParams, safeLimit, offset) as DeviceData[]

        return {
            success: true,
            data: devices,
            total,
            currentPage,
            totalPages
        }
    } catch (error) {
        return {
            success: false,
            data: [],
            total: 0,
            currentPage: 1,
            totalPages: 0,
            message: error instanceof Error
                ? error.message
                : "فشل جلب الأجهزة"
        }
    }
}

export async function createDevice(
    name: string
): Promise<CreateDeviceResponse> {
    try {
        const validation = validateDevice(name)

        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            }
        }

        const database = ensureDevicesTable()

        const result = database.prepare(`
            INSERT INTO devices (name)
            VALUES (?)
        `).run(validation.name)

        return {
            success: true,
            data: {
                id: Number(result.lastInsertRowid),
                name: validation.name
            },
            message: "تم إنشاء الجهاز بنجاح"
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : ""

        return {
            success: false,
            message: message.includes("UNIQUE constraint failed")
                ? "اسم الجهاز موجود بالفعل"
                : "فشل إنشاء الجهاز"
        }
    }
}

export async function deleteDevice(
    id: number
): Promise<DeleteDeviceResponse> {
    try {
        const database = ensureDevicesTable()

        const result = database.prepare(`
            DELETE FROM devices
            WHERE id = ?
        `).run(Number(id))

        if (!result.changes) {
            return {
                success: false,
                message: "الجهاز غير موجود"
            }
        }

        return {
            success: true,
            message: "تم حذف الجهاز بنجاح",
            data: Number(id)
        }
    } catch {
        return {
            success: false,
            message: "فشل حذف الجهاز"
        }
    }
}

export async function updateDevice(
    id: number,
    name: string
): Promise<UpdateDeviceResponse> {
    try {
        const validation = validateDevice(name)

        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            }
        }

        const database = ensureDevicesTable()

        const result = database.prepare(`
            UPDATE devices
            SET name = ?
            WHERE id = ?
        `).run(validation.name, Number(id))

        if (!result.changes) {
            return {
                success: false,
                message: "الجهاز غير موجود"
            }
        }

        return {
            success: true,
            data: {
                id: Number(id),
                name: validation.name
            },
            message: "تم تحديث الجهاز بنجاح"
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : ""

        return {
            success: false,
            message: message.includes("UNIQUE constraint failed")
                ? "اسم الجهاز موجود بالفعل"
                : "فشل تحديث الجهاز"
        }
    }
}

export async function getDevice(
    id: number
): Promise<GetDeviceResponse> {
    try {
        const database = ensureDevicesTable()

        const device = database.prepare(`
            SELECT id, name
            FROM devices
            WHERE id = ?
        `).get(Number(id)) as DeviceData | undefined

        if (!device) {
            return {
                success: false,
                message: "الجهاز غير موجود"
            }
        }

        return {
            success: true,
            data: device
        }
    } catch {
        return {
            success: false,
            message: "فشل الحصول على الجهاز"
        }
    }
}
