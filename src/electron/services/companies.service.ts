
import { getDatabase } from "../database/database.js"

type CompanyData = {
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

function ensureCompaniesTable() {
    const database = getDatabase()

    database.exec(`
        CREATE TABLE IF NOT EXISTS companies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL COLLATE NOCASE UNIQUE
        )
    `)

    return database
}

function validateCompany(name: string): ValidationResult {
    const normalizedName = String(name ?? "").trim()

    if (!normalizedName) {
        return {
            valid: false,
            message: "اسم الشركة مطلوب"
        }
    }

    return {
        valid: true,
        name: normalizedName
    }
}

export async function getAllCompanies(
    page = 1,
    limit = 10,
    searchTerm = ""
): Promise<CompaniesResponse> {
    try {
        const database = ensureCompaniesTable()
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
            SELECT COUNT(*) as total
            FROM companies
            ${whereClause}
        `).get(...searchParams) as {
            total: number
        }

        const total = totalResult.total
        const totalPages = Math.ceil(total / safeLimit)
        const currentPage = Math.min(safePage, Math.max(totalPages, 1))
        const offset = (currentPage - 1) * safeLimit

        const companies = database.prepare(`
            SELECT id, name
            FROM companies
            ${whereClause}
            ORDER BY name ASC
            LIMIT ? OFFSET ?
        `).all(
            ...searchParams,
            safeLimit,
            offset
        ) as CompanyData[]

        return {
            success: true,
            data: companies,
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
                : "فشل جلب الشركات"
        }
    }
}

export async function createCompany(
    name: string
): Promise<CreateCompanyResponse> {
    try {
        const validation = validateCompany(name)

        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            }
        }

        const database = ensureCompaniesTable()

        const result = database.prepare(`
            INSERT INTO companies (name)
            VALUES (?)
        `).run(validation.name)

        return {
            success: true,
            data: {
                id: Number(result.lastInsertRowid),
                name: validation.name
            },
            message: "تم إنشاء الشركة بنجاح"
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : ""

        return {
            success: false,
            message: message.includes("UNIQUE constraint failed")
                ? "اسم الشركة موجود بالفعل"
                : "فشل إنشاء الشركة"
        }
    }
}

export async function deleteCompany(
    id: number
): Promise<DeleteCompanyResponse> {
    try {
        const database = ensureCompaniesTable()

        const result = database.prepare(`
            DELETE FROM companies
            WHERE id = ?
        `).run(Number(id))

        if (!result.changes) {
            return {
                success: false,
                message: "الشركة غير موجودة"
            }
        }

        return {
            success: true,
            message: "تم حذف الشركة بنجاح",
            data: Number(id)
        }
    } catch {
        return {
            success: false,
            message: "فشل حذف الشركة"
        }
    }
}

export async function updateCompany(
    id: number,
    name: string
): Promise<UpdateCompanyResponse> {
    try {
        const validation = validateCompany(name)

        if (!validation.valid) {
            return {
                success: false,
                message: validation.message
            }
        }

        const database = ensureCompaniesTable()

        const result = database.prepare(`
            UPDATE companies
            SET name = ?
            WHERE id = ?
        `).run(validation.name, Number(id))

        if (!result.changes) {
            return {
                success: false,
                message: "الشركة غير موجودة"
            }
        }

        return {
            success: true,
            data: {
                id: Number(id),
                name: validation.name
            },
            message: "تم تحديث الشركة بنجاح"
        }
    } catch (error) {
        const message = error instanceof Error ? error.message : ""

        return {
            success: false,
            message: message.includes("UNIQUE constraint failed")
                ? "اسم الشركة موجود بالفعل"
                : "فشل تحديث الشركة"
        }
    }
}

export async function getCompany(
    id: number
): Promise<GetCompanyResponse> {
    try {
        const database = ensureCompaniesTable()

        const company = database.prepare(`
            SELECT id, name
            FROM companies
            WHERE id = ?
        `).get(Number(id)) as CompanyData | undefined

        if (!company) {
            return {
                success: false,
                message: "الشركة غير موجودة"
            }
        }

        return {
            success: true,
            data: company
        }
    } catch {
        return {
            success: false,
            message: "فشل الحصول على الشركة"
        }
    }
}
