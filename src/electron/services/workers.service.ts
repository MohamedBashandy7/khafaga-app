
import { getDatabase } from "../database/database.js"

type WorkerData = {
    id: number
    name: string
    phone: string
}

type ValidationResult =
    | {
          valid: true
          name: string
          phone: string
      }
    | {
          valid: false
          message: string
      }

function ensureWorkersTable() {
    const database = getDatabase()

    database.exec(`
        CREATE TABLE IF NOT EXISTS workers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL
        )
    `)

    return database
}

function validateWorker(
    name: string,
    phone: string
): ValidationResult {
    const normalizedName = String(name ?? "").trim()
    const normalizedPhone = String(phone ?? "").trim()

    if (!normalizedName) {
        return {
            valid: false,
            message: "اسم العامل مطلوب"
        }
    }

    if (!normalizedPhone) {
        return {
            valid: false,
            message: "رقم هاتف العامل مطلوب"
        }
    }

    if (!/^[0-9+\-\s()]{7,20}$/.test(normalizedPhone)) {
        return {
            valid: false,
            message: "رقم الهاتف غير صحيح"
        }
    }

    return {
        valid: true,
        name: normalizedName,
        phone: normalizedPhone
    }
}

export async function getAllWorkers(
    page = 1,
    limit = 10,
    searchTerm = ""
): Promise<WorkersResponse> {
    try {
        const database = ensureWorkersTable()
        const safePage = Math.max(1, Math.floor(Number(page) || 1))
        const safeLimit = Math.max(1, Math.floor(Number(limit) || 10))
        const search = String(searchTerm ?? "").trim()
        const searchPattern = `%${search}%`

        const whereClause = search
            ? "WHERE name LIKE ? OR phone LIKE ?"
            : ""

        const searchParams = search
            ? [searchPattern, searchPattern]
            : []

        const totalResult = database.prepare(`
            SELECT COUNT(*) AS total
            FROM workers
            ${whereClause}
        `).get(...searchParams) as {
            total: number
        }

        const total = totalResult.total
        const totalPages = Math.ceil(total / safeLimit)
        const currentPage = Math.min(safePage, Math.max(totalPages, 1))
        const offset = (currentPage - 1) * safeLimit

        const workers = database.prepare(`
            SELECT id, name, phone
            FROM workers
            ${whereClause}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
        `).all(
            ...searchParams,
            safeLimit,
            offset
        ) as WorkerData[]

        return {
            success: true,
            data: workers,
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
                : "فشل جلب العمال"
        }
    }
}

export async function createWorker(
    name: string,
    phone: string
): Promise<CreateWorkerResponse> {
    try {
        const validation = validateWorker(name, phone)

        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            }
        }

        const database = ensureWorkersTable()

        const result = database.prepare(`
            INSERT INTO workers (name, phone)
            VALUES (?, ?)
        `).run(validation.name, validation.phone)

        return {
            success: true,
            data: {
                id: Number(result.lastInsertRowid),
                name: validation.name,
                phone: validation.phone
            },
            message: "تم إضافة العامل بنجاح"
        }
    } catch {
        return {
            success: false,
            message: "فشل إضافة العامل"
        }
    }
}

export async function deleteWorker(
    id: number
): Promise<DeleteWorkerResponse> {
    try {
        const database = ensureWorkersTable()

        const result = database.prepare(`
            DELETE FROM workers
            WHERE id = ?
        `).run(Number(id))

        if (!result.changes) {
            return {
                success: false,
                message: "العامل غير موجود"
            }
        }

        return {
            success: true,
            message: "تم حذف العامل بنجاح",
            data: id
        }
    } catch {
        return {
            success: false,
            message: "فشل حذف العامل"
        }
    }
}

export async function updateWorker(
    id: number,
    name: string,
    phone: string
): Promise<UpdateWorkerResponse> {
    try {
        const validation = validateWorker(name, phone)

        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            }
        }

        const database = ensureWorkersTable()

        const result = database.prepare(`
            UPDATE workers
            SET name = ?, phone = ?
            WHERE id = ?
        `).run(
            validation.name,
            validation.phone,
            Number(id)
        )

        if (!result.changes) {
            return {
                success: false,
                message: "العامل غير موجود"
            }
        }

        return {
            success: true,
            data: {
                id: Number(id),
                name: validation.name,
                phone: validation.phone
            },
            message: "تم تحديث بيانات العامل بنجاح"
        }
    } catch {
        return {
            success: false,
            message: "فشل تحديث بيانات العامل"
        }
    }
}

export async function getWorker(
    id: number
): Promise<GetWorkerResponse> {
    try {
        const database = ensureWorkersTable()

        const worker = database.prepare(`
            SELECT id, name, phone
            FROM workers
            WHERE id = ?
        `).get(Number(id)) as WorkerData | undefined

        if (!worker) {
            return {
                success: false,
                message: "العامل غير موجود"
            }
        }

        return {
            success: true,
            data: worker
        }
    } catch {
        return {
            success: false,
            message: "فشل الحصول على بيانات العامل"
        }
    }
}
