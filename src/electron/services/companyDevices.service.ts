
import { getDatabase } from "../database/database.js"

type CompanyDeviceData = {
    id: number
    name: string
    isAssigned: boolean
}

type GetCompanyDevicesResponse = {
    success: boolean
    data: CompanyDeviceData[]
    message?: string
}

type UpdateCompanyDevicesResponse = {
    success: boolean
    data?: number[]
    message?: string
}

type DeleteCompanyDeviceResponse = {
    success: boolean
    data?: number
    message?: string
}

function ensureCompanyDevicesTable() {
    const database = getDatabase()

    database.exec("PRAGMA foreign_keys = ON")

    database.exec(`
        CREATE TABLE IF NOT EXISTS company_devices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            company_id INTEGER NOT NULL,
            device_id INTEGER NOT NULL,
            UNIQUE(company_id, device_id),
            FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
            FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE
        )
    `)

    database.exec(`
        CREATE INDEX IF NOT EXISTS idx_company_devices_company_id
        ON company_devices(company_id)
    `)

    database.exec(`
        CREATE INDEX IF NOT EXISTS idx_company_devices_device_id
        ON company_devices(device_id)
    `)

    return database
}

export async function getCompanyDevices(
    companyId: number
): Promise<GetCompanyDevicesResponse> {
    try {
        const database = ensureCompanyDevicesTable()
        const safeCompanyId = Number(companyId)

        if (!Number.isInteger(safeCompanyId) || safeCompanyId <= 0) {
            return {
                success: false,
                data: [],
                message: "رقم الشركة غير صحيح"
            }
        }

        const company = database.prepare(`
            SELECT id
            FROM companies
            WHERE id = ?
        `).get(safeCompanyId)

        if (!company) {
            return {
                success: false,
                data: [],
                message: "الشركة غير موجودة"
            }
        }

        const devices = database.prepare(`
            SELECT
                d.id,
                d.name,
                CASE
                    WHEN cd.device_id IS NOT NULL THEN 1
                    ELSE 0
                END AS isAssigned
            FROM devices d
            LEFT JOIN company_devices cd
                ON cd.device_id = d.id
                AND cd.company_id = ?
            ORDER BY d.name ASC
        `).all(safeCompanyId) as {
            id: number
            name: string
            isAssigned: number
        }[]

        return {
            success: true,
            data: devices.map(device => ({
                ...device,
                isAssigned: Boolean(device.isAssigned)
            }))
        }
    } catch (error) {
        return {
            success: false,
            data: [],
            message: error instanceof Error
                ? error.message
                : "فشل جلب أجهزة الشركة"
        }
    }
}

export async function updateCompanyDevices(
    companyId: number,
    deviceIds: number[]
): Promise<UpdateCompanyDevicesResponse> {
    try {
        const database = ensureCompanyDevicesTable()
        const safeCompanyId = Number(companyId)

        if (!Number.isInteger(safeCompanyId) || safeCompanyId <= 0) {
            return {
                success: false,
                message: "رقم الشركة غير صحيح"
            }
        }

        if (!Array.isArray(deviceIds)) {
            return {
                success: false,
                message: "قائمة الأجهزة غير صحيحة"
            }
        }

        const company = database.prepare(`
            SELECT id
            FROM companies
            WHERE id = ?
        `).get(safeCompanyId)

        if (!company) {
            return {
                success: false,
                message: "الشركة غير موجودة"
            }
        }

        const normalizedDeviceIds = [...new Set(
            deviceIds.map(Number)
        )]

        if (normalizedDeviceIds.some(
            id => !Number.isInteger(id) || id <= 0
        )) {
            return {
                success: false,
                message: "يوجد رقم جهاز غير صحيح"
            }
        }

        if (normalizedDeviceIds.length > 0) {
            const placeholders = normalizedDeviceIds.map(() => "?").join(",")

            const existingDevices = database.prepare(`
                SELECT id
                FROM devices
                WHERE id IN (${placeholders})
            `).all(...normalizedDeviceIds) as { id: number }[]

            if (existingDevices.length !== normalizedDeviceIds.length) {
                return {
                    success: false,
                    message: "يوجد جهاز غير موجود"
                }
            }
        }

        database.exec("BEGIN TRANSACTION")

        try {
            database.prepare(`
                DELETE FROM company_devices
                WHERE company_id = ?
            `).run(safeCompanyId)

            const insertDevice = database.prepare(`
                INSERT INTO company_devices (
                    company_id,
                    device_id
                )
                VALUES (?, ?)
            `)

            for (const deviceId of normalizedDeviceIds) {
                insertDevice.run(safeCompanyId, deviceId)
            }

            database.exec("COMMIT")

            return {
                success: true,
                data: normalizedDeviceIds,
                message: "تم تحديث أجهزة الشركة بنجاح"
            }
        } catch (error) {
            database.exec("ROLLBACK")
            throw error
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "فشل تحديث أجهزة الشركة"
        }
    }
}

export async function deleteCompanyDevice(
    companyId: number,
    deviceId: number
): Promise<DeleteCompanyDeviceResponse> {
    try {
        const database = ensureCompanyDevicesTable()
        const safeCompanyId = Number(companyId)
        const safeDeviceId = Number(deviceId)

        if (!Number.isInteger(safeCompanyId) || safeCompanyId <= 0) {
            return {
                success: false,
                message: "رقم الشركة غير صحيح"
            }
        }

        if (!Number.isInteger(safeDeviceId) || safeDeviceId <= 0) {
            return {
                success: false,
                message: "رقم الجهاز غير صحيح"
            }
        }

        const company = database.prepare(`
            SELECT id
            FROM companies
            WHERE id = ?
        `).get(safeCompanyId)

        if (!company) {
            return {
                success: false,
                message: "الشركة غير موجودة"
            }
        }

        const device = database.prepare(`
            SELECT id
            FROM devices
            WHERE id = ?
        `).get(safeDeviceId)

        if (!device) {
            return {
                success: false,
                message: "الجهاز غير موجود"
            }
        }

        const result = database.prepare(`
            DELETE FROM company_devices
            WHERE company_id = ?
            AND device_id = ?
        `).run(safeCompanyId, safeDeviceId)

        if (result.changes === 0) {
            return {
                success: false,
                message: "الجهاز غير مرتبط بهذه الشركة"
            }
        }

        return {
            success: true,
            data: safeDeviceId,
            message: "تم حذف الجهاز من الشركة بنجاح"
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "فشل حذف الجهاز من الشركة"
        }
    }
}
