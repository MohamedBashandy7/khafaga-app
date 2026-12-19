
type DashboardStats = {
    completedInvoices: number
    remainingInvoices: number
    totalCategories: number
}

type DashboardStatsResponse = {
    success: boolean
    data: DashboardStats
    message?: string
}

type ThemeSettings = {
    type: "image" | "gradient"
    value: string
}

type LoginCredentials = {
    email: string
    password: string
}

type SetupAdminCredentials = {
    name: string
    email: string
    password: string
}

type SetupAdminResult =
    | { success: true }
    | { success: false; message: string }

type CurrentAuthUser = {
    id: string
    name: string
    email: string
    role: string
}

type UpdateAdminProfileData = {
    name: string
    email: string
    currentPassword: string
    newPassword: string
}

type UpdateAdminProfileResult = {
    success: boolean
    message?: string
}

type FieldError = {
    type: string
    value: string
    msg: string
    path: string
    location: string
}

type LoginResult =
    | { success: true; user: { name: string; role: string } }
    | { success: false; message: string; fieldErrors?: FieldError[] }

type Category = {
    code: string
    name: string
}

interface CategoriesResponse {
    success: boolean
    data: CategoryData[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type CreateCategoryResponse = {
    success: boolean
    data?: Category
    message?: string
    errors?: FieldError[]
}

type DeleteCategoryResponse = {
    success: boolean
    message?: string
    data?: string
}

type GetCategoryResponse = {
    success: boolean
    data?: Category
    message?: string
    errors?: FieldError[]
}

type UpdateCategoryResponse = {
    success: boolean
    data?: Category
    message?: string
    errors?: FieldError[]
}

type StockInvoice = {
    invoiceId: number
    invoiceNo: string
    invoiceDate: string
    quantity: number | null
    remainingQuantity: number | null
    isClosed: number
    hasUnknownQuantity: number
}

type StockCategory = {
    code: string
    name: string
    invoiceCount: number
    availableQuantity: number
    unknownQuantityInvoices: number
    invoices: StockInvoice[]
}

type SearchCategoriesStockResponse = {
    success: boolean
    data: StockCategory[]
    message?: string
}

type AppWorker = {
    id: number
    name: string
    phone: string
}

type WorkersResponse = {
    success: boolean
    data: AppWorker[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type CreateWorkerResponse = {
    success: boolean
    data?: AppWorker
    message?: string
    errors?: FieldError[]
}

type DeleteWorkerResponse = {
    success: boolean
    message?: string
    data?: number
}

type UpdateWorkerResponse = {
    success: boolean
    data?: AppWorker
    message?: string
    errors?: FieldError[]
}

type GetWorkerResponse = {
    success: boolean
    data?: AppWorker
    message?: string
    errors?: FieldError[]
}

type Device = {
    id: number
    name: string
}

type DevicesResponse = {
    success: boolean
    data: Device[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type CreateDeviceResponse = {
    success: boolean
    data?: Device
    message?: string
    errors?: FieldError[]
}

type DeleteDeviceResponse = {
    success: boolean
    message?: string
    data?: number
}

type UpdateDeviceResponse = {
    success: boolean
    data?: Device
    message?: string
    errors?: FieldError[]
}

type GetDeviceResponse = {
    success: boolean
    data?: Device
    message?: string
    errors?: FieldError[]
}

type Company = {
    id: number
    name: string
}

type CompaniesResponse = {
    success: boolean
    data: Company[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type CreateCompanyResponse = {
    success: boolean
    data?: Company
    message?: string
    errors?: FieldError[]
}

type DeleteCompanyResponse = {
    success: boolean
    message?: string
    data?: number
}

type UpdateCompanyResponse = {
    success: boolean
    data?: Company
    message?: string
    errors?: FieldError[]
}

type GetCompanyResponse = {
    success: boolean
    data?: Company
    message?: string
    errors?: FieldError[]
}

type CompanyDevice = {
    id: number
    name: string
    isAssigned: boolean
}

type GetCompanyDevicesResponse = {
    success: boolean
    data?: CompanyDevice[]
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

type CompanyDeviceMaintenanceStatus = {
    id: number
    name: string
    isAssigned: boolean
}

type GetCompanyDeviceMaintenanceStatusesResponse = {
    success: boolean
    data?: CompanyDeviceMaintenanceStatus[]
    message?: string
}

type UpdateCompanyDeviceMaintenanceStatusesResponse = {
    success: boolean
    data?: number[]
    message?: string
}

type WorkerMaintenancePrice = {
    id: number
    workerId: number
    workerName: string
    companyId: number
    companyName: string
    deviceId: number
    deviceName: string
    maintenanceStatusId: number
    maintenanceStatusName: string
    price: number
    effectiveFrom: string
    effectiveTo: string | null
    isCurrent: boolean
}

type WorkerCurrentMaintenancePrice = {
    id: number
    workerId: number
    companyId: number
    deviceId: number
    maintenanceStatusId: number
    price: number
    effectiveFrom: string
}

type GetWorkerMaintenancePricesResponse = {
    success: boolean
    data?: WorkerMaintenancePrice[]
    message?: string
}

type GetCurrentWorkerMaintenancePriceResponse = {
    success: boolean
    data?: WorkerCurrentMaintenancePrice | null
    message?: string
}

type SetWorkerMaintenancePriceResponse = {
    success: boolean
    data?: {
        id: number
        price: number
        unchanged?: boolean
        effectiveFrom?: string
        previousPriceId?: number | null
    }
    message?: string
}

type DeleteCurrentWorkerMaintenancePriceResponse = {
    success: boolean
    data?: number
    message?: string
}

type WorkerReportInput = {
    id?: number
    reportNo: string
    companyId: number
    deviceId: number
    maintenanceStatusId: number
    outsideWarrantyAmount: number
}

type WorkerReportDayInput = {
    workerId: number
    reportDate: string
    reports: WorkerReportInput[]
}

type WorkerReportRecord = {
    id: number
    reportNo: string
    companyId: number
    companyName: string
    deviceId: number
    deviceName: string
    maintenanceStatusId: number
    maintenanceStatusName: string
    workerPrice: number
    outsideWarrantyAmount: number
    createdAt: string
}

type WorkerReportDay = {
    id: number
    workerId: number
    workerName: string
    reportDate: string
    isSettled: boolean
    settledAt: string | null
    totalWorkerPrices: number
    totalOutsideWarranty: number
    netTotal: number
    reports: WorkerReportRecord[]
}

type WorkerReportMutationResult =
    | {
        success: true
        data: WorkerReportDay
        message?: string
    }
    | {
        success: false
        message: string
        errors?: FieldError[]
    }

type WorkerReportDaysResult =
    | {
        success: true
        data: WorkerReportDay[]
        total: number
        currentPage: number
        totalPages: number
        message?: string
    }
    | {
        success: false
        message: string
    }

type MaintenanceStatus = {
    id: number
    name: string
}

type MaintenanceStatusesResponse = {
    success: boolean
    data: MaintenanceStatus[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type CreateMaintenanceStatusResponse = {
    success: boolean
    data?: MaintenanceStatus
    message?: string
    errors?: FieldError[]
}

type DeleteMaintenanceStatusResponse = {
    success: boolean
    message?: string
    data?: number
}

type UpdateMaintenanceStatusResponse = {
    success: boolean
    data?: MaintenanceStatus
    message?: string
    errors?: FieldError[]
}

type GetMaintenanceStatusResponse = {
    success: boolean
    data?: MaintenanceStatus
    message?: string
    errors?: FieldError[]
}

type Product = {
    _id: string
    name: string
    barcode?: string
    category_id: {
        _id: string
        name: string
    }
    wholesale_wholesale_price: number
    wholesale_price: number
    selling_price: number
    status: "1" | "0"
    created_at: string
    updated_at: string
}

type ProductsResponse = {
    success: boolean
    data: Product[]
    message?: string
}

type CreateProductResponse = {
    success: boolean
    data?: Product
    message?: string
    errors?: FieldError[]
}

type DeleteProductResponse = {
    success: boolean
    message?: string
    data?: string
}

type UpdateProductResponse = {
    success: boolean
    data?: Product
    message?: string
    errors?: FieldError[]
}

type GetProductResponse = {
    success: boolean
    data?: Product
    message?: string
    errors?: FieldError[]
}

type Expense = {
    _id: string
    name: string
    amount: number
    created_at: string
    updated_at: string
}

type ExpensesResponse = {
    success: boolean
    data: Expense[]
    message?: string
}

type CreateExpenseResponse = {
    success: boolean
    data?: Expense
    message?: string
    errors?: FieldError[]
}

type DeleteExpenseResponse = {
    success: boolean
    message?: string
    data?: string
}

type UpdateExpenseResponse = {
    success: boolean
    data?: Expense
    message?: string
    errors?: FieldError[]
}

type GetExpenseResponse = {
    success: boolean
    data?: Expense
    message?: string
    errors?: FieldError[]
}

type Employee = {
    _id: string
    name: string
    salary: number
    shiftStart: string
    shiftEnd: string
    created_at: string
    updated_at: string
}

type EmployeesResponse = {
    success: boolean
    data: Employee[]
    message?: string
}

type CreateEmployeeResponse = {
    success: boolean
    data?: Employee
    message?: string
    errors?: FieldError[]
}

type DeleteEmployeeResponse = {
    success: boolean
    message?: string
    data?: string
}

type UpdateEmployeeResponse = {
    success: boolean
    data?: Employee
    message?: string
    errors?: FieldError[]
}

type GetEmployeeResponse = {
    success: boolean
    data?: Employee
    message?: string
    errors?: FieldError[]
}

type ActiveAttendanceItem = {
    employee: {
        _id: string
        name: string
        salary: number
        shiftStart: string
        shiftEnd: string
    }
    attendance: {
        _id: string
        checkIn: string | null
        checkOut: string | null
        date: string
    } | null
}

type ActiveAttendanceResponse = {
    success: boolean
    data: ActiveAttendanceItem[]
    message?: string
}

type MarkAttendanceResponse = {
    success: boolean
    data?: AttendanceRecord
    message?: string
    errors?: FieldError[]
}

type MonthlyReportItem = {
    date: string
    employee: {
        _id: string
        name: string
        salary: number
    }
    shiftStart: string
    shiftEnd: string
    checkIn: string
    checkOut: string
    delayMinutes: number
    earlyMinutes: number
    workedMinutes: number
    deduction: number
}

type MonthlyReportResponse = {
    success: boolean
    data: MonthlyReportItem[]
    message?: string
}

type Governorate = {
    _id: string
    name: string
}

type GovernoratesResponse = {
    success: boolean
    data: Governorate[]
    message?: string
}

type Supplier = {
    _id: string
    name: string
    phone: string
    address: string
    governorate: Governorate
    created_at: string
    updated_at: string
}

type SuppliersResponse = {
    success: boolean
    data: Supplier[]
    message?: string
}

type CreateSupplierResponse = {
    success: boolean
    data?: Supplier
    message?: string
    errors?: FieldError[]
}

type DeleteSupplierResponse = {
    success: boolean
    message?: string
    data?: string
}

type UpdateSupplierResponse = {
    success: boolean
    data?: Supplier
    message?: string
    errors?: FieldError[]
}

type GetSupplierResponse = {
    success: boolean
    data?: Supplier
    message?: string
    errors?: FieldError[]
}

type InvoicePurchaseItem = {
    categoryCode: string
    categoryName: string
    quantity: number | null
    price: number
    total: number | null
}

type InvoicePurchaseSubmitItem = {
    categoryCode: string
    quantity: number | null
    price: number
}

type InvoicePurchase = {
    id: string
    invoiceNo: string
    invoiceDate: string
    items: InvoicePurchaseItem[]
    total: number | null
    isDepleted: boolean
}

type InvoicePurchaseStatus = "" | "depleted" | "remaining"
type InvoicePurchaseSortOrder = "newest" | "oldest"

type InvoicesPurchaseResponse = {
    success: boolean
    data: InvoicePurchase[]
    total: number
    currentPage: number
    totalPages: number
    message?: string
}

type GetInvoicePurchaseResponse = {
    success: boolean
    data?: InvoicePurchase
    message?: string
    errors?: FieldError[]
}

type CreateInvoicePurchaseResponse = {
    success: boolean
    data?: InvoicePurchase
    message?: string
    errors?: FieldError[]
}

type UpdateInvoicePurchaseResponse = {
    success: boolean
    data?: InvoicePurchase
    message?: string
    errors?: FieldError[]
}

type DeleteInvoicePurchaseResponse = {
    success: boolean
    message?: string
}

type PurchaseStockOperationResponse = {
    success: boolean
    message: string
    remainingQuantity?: number
}

type EventPayloadMapping = {
    statistics: Stats
    getStatisticsData: StaticData
    getToken: string | null
    login: LoginResult
    logout: void

    "auth:isSetupRequired": boolean
    "auth:setupSuperAdmin": SetupAdminResult
    "auth:getCurrentUser": CurrentAuthUser | null
    "auth:updateProfile": UpdateAdminProfileResult

    "theme:get": ThemeSettings
    "theme:set": void

    "stats:getDashboard": DashboardStatsResponse

    "categories:getAll": CategoriesResponse
    "categories:create": CreateCategoryResponse
    "categories:delete": DeleteCategoryResponse
    "categories:update": UpdateCategoryResponse
    "categories:get": GetCategoryResponse
    "categories:searchStock": SearchCategoriesStockResponse

    "workers:getAll": WorkersResponse
    "workers:create": CreateWorkerResponse
    "workers:delete": DeleteWorkerResponse
    "workers:update": UpdateWorkerResponse
    "workers:get": GetWorkerResponse

    "devices:getAll": DevicesResponse
    "devices:create": CreateDeviceResponse
    "devices:delete": DeleteDeviceResponse
    "devices:update": UpdateDeviceResponse
    "devices:get": GetDeviceResponse

    "companies:getAll": CompaniesResponse
    "companies:create": CreateCompanyResponse
    "companies:delete": DeleteCompanyResponse
    "companies:update": UpdateCompanyResponse
    "companies:get": GetCompanyResponse

    "companyDevices:getAll": GetCompanyDevicesResponse
    "companyDevices:update": UpdateCompanyDevicesResponse
    "companyDevices:delete": DeleteCompanyDeviceResponse

    "companyDeviceMaintenanceStatuses:getAll": GetCompanyDeviceMaintenanceStatusesResponse
    "companyDeviceMaintenanceStatuses:update": UpdateCompanyDeviceMaintenanceStatusesResponse

    "workerMaintenancePrices:getAll": GetWorkerMaintenancePricesResponse
    "workerMaintenancePrices:getCurrent": GetCurrentWorkerMaintenancePriceResponse
    "workerMaintenancePrices:set": SetWorkerMaintenancePriceResponse
    "workerMaintenancePrices:deleteCurrent": DeleteCurrentWorkerMaintenancePriceResponse

    "workerReports:getDay": WorkerReportMutationResult
    "workerReports:saveDay": WorkerReportMutationResult
    "workerReports:getAllDays": WorkerReportDaysResult
    "workerReports:settleDay": WorkerReportMutationResult

    "maintenanceStatuses:getAll": MaintenanceStatusesResponse
    "maintenanceStatuses:create": CreateMaintenanceStatusResponse
    "maintenanceStatuses:delete": DeleteMaintenanceStatusResponse
    "maintenanceStatuses:update": UpdateMaintenanceStatusResponse
    "maintenanceStatuses:get": GetMaintenanceStatusResponse

    "products:getAll": ProductsResponse
    "products:create": CreateProductResponse
    "products:delete": DeleteProductResponse
    "products:update": UpdateProductResponse
    "products:get": GetProductResponse

    "expenses:getAll": ExpensesResponse
    "expenses:create": CreateExpenseResponse
    "expenses:delete": DeleteExpenseResponse
    "expenses:update": UpdateExpenseResponse
    "expenses:get": GetExpenseResponse

    "employees:getAll": EmployeesResponse
    "employees:create": CreateEmployeeResponse
    "employees:delete": DeleteEmployeeResponse
    "employees:update": UpdateEmployeeResponse
    "employees:get": GetEmployeeResponse

    "attendance:getActive": ActiveAttendanceResponse
    "attendance:getReport": MonthlyReportResponse
    "attendance:mark": MarkAttendanceResponse

    "suppliers:getAll": SuppliersResponse
    "suppliers:create": CreateSupplierResponse
    "suppliers:delete": DeleteSupplierResponse
    "suppliers:update": UpdateSupplierResponse
    "suppliers:get": GetSupplierResponse

    "governorates:getAll": GovernoratesResponse

    "invoicesPurchase:getAll": InvoicesPurchaseResponse
    "invoicesPurchase:get": GetInvoicePurchaseResponse
    "invoicesPurchase:create": CreateInvoicePurchaseResponse
    "invoicesPurchase:update": UpdateInvoicePurchaseResponse
    "invoicesPurchase:delete": DeleteInvoicePurchaseResponse
    "invoicesPurchase:deduct": PurchaseStockOperationResponse
    "invoicesPurchase:closeCategory": PurchaseStockOperationResponse
}

type UnsupscribeFunc = () => void

declare module "*.png" {
    const value: string
    export default value
}

declare module "*.jpg" {
    const value: string
    export default value
}

declare module "*.jpeg" {
    const value: string
    export default value
}

declare module "*.svg" {
    const value: string
    export default value
}

interface Window {
    electron: {
        auth: {
            getToken: () => Promise<string | null>
            login: (credentials: LoginCredentials) => Promise<LoginResult>
            logout: () => Promise<void>
            isSetupRequired: () => Promise<boolean>
            setupSuperAdmin: (data: SetupAdminCredentials) => Promise<SetupAdminResult>
            getCurrentUser: () => Promise<CurrentAuthUser | null>
            updateProfile: (data: UpdateAdminProfileData) => Promise<UpdateAdminProfileResult>
        }
        theme: {
            get(): Promise<ThemeSettings>
            set(theme: ThemeSettings): Promise<void>
        }
        stats: {
            getDashboard(): Promise<DashboardStatsResponse>
        }
        categories: {
            getAllCategories: (
                page?: number,
                limit?: number,
                search?: string
            ) => Promise<CategoriesResponse>
            createCategory(code: string, name: string): Promise<CreateCategoryResponse>
            deleteCategory(code: string): Promise<DeleteCategoryResponse>
            updateCategory(
                oldCode: string,
                newCode: string,
                name: string
            ): Promise<UpdateCategoryResponse>
            searchCategoriesStock(
                search?: string
            ): Promise<SearchCategoriesStockResponse>
            getCategory(code: string): Promise<GetCategoryResponse>
        }
        workers: {
            getAllWorkers(
                page?: number,
                limit?: number,
                search?: string
            ): Promise<WorkersResponse>
            createWorker(
                name: string,
                phone: string
            ): Promise<CreateWorkerResponse>
            deleteWorker(id: number): Promise<DeleteWorkerResponse>
            updateWorker(
                id: number,
                name: string,
                phone: string
            ): Promise<UpdateWorkerResponse>
            getWorker(id: number): Promise<GetWorkerResponse>
        }
        devices: {
            getAllDevices(
                page?: number,
                limit?: number,
                search?: string
            ): Promise<DevicesResponse>
            createDevice(name: string): Promise<CreateDeviceResponse>
            deleteDevice(id: number): Promise<DeleteDeviceResponse>
            updateDevice(
                id: number,
                name: string
            ): Promise<UpdateDeviceResponse>
            getDevice(id: number): Promise<GetDeviceResponse>
        }
        companies: {
            getAllCompanies(
                page?: number,
                limit?: number,
                search?: string
            ): Promise<CompaniesResponse>
            createCompany(name: string): Promise<CreateCompanyResponse>
            deleteCompany(id: number): Promise<DeleteCompanyResponse>
            updateCompany(
                id: number,
                name: string
            ): Promise<UpdateCompanyResponse>
            getCompany(id: number): Promise<GetCompanyResponse>
        }
        companyDevices: {
            getCompanyDevices(
                companyId: number
            ): Promise<GetCompanyDevicesResponse>
            updateCompanyDevices(
                companyId: number,
                deviceIds: number[]
            ): Promise<UpdateCompanyDevicesResponse>
            deleteCompanyDevice(
                companyId: number,
                deviceId: number
            ): Promise<DeleteCompanyDeviceResponse>
        }
        companyDeviceMaintenanceStatuses: {
            getAll(
                companyId: number,
                deviceId: number
            ): Promise<GetCompanyDeviceMaintenanceStatusesResponse>
            update(
                companyId: number,
                deviceId: number,
                maintenanceStatusIds: number[]
            ): Promise<UpdateCompanyDeviceMaintenanceStatusesResponse>
        }
        workerMaintenancePrices: {
            getAll(
                workerId: number
            ): Promise<GetWorkerMaintenancePricesResponse>
            getCurrent(
                workerId: number,
                companyId: number,
                deviceId: number,
                maintenanceStatusId: number
            ): Promise<GetCurrentWorkerMaintenancePriceResponse>
            set(
                workerId: number,
                companyId: number,
                deviceId: number,
                maintenanceStatusId: number,
                price: number
            ): Promise<SetWorkerMaintenancePriceResponse>
            deleteCurrent(
                workerId: number,
                companyId: number,
                deviceId: number,
                maintenanceStatusId: number
            ): Promise<DeleteCurrentWorkerMaintenancePriceResponse>
        }
        workerReports: {
            getDay(
                workerId: number,
                reportDate: string
            ): Promise<WorkerReportMutationResult>
            saveDay(
                input: WorkerReportDayInput
            ): Promise<WorkerReportMutationResult>
            getAllDays(
                workerId: number,
                page?: number,
                limit?: number
            ): Promise<WorkerReportDaysResult>
            settleDay(
                workerId: number,
                reportDate: string
            ): Promise<WorkerReportMutationResult>
        }
        maintenanceStatuses: {
            getAll(
                page?: number,
                limit?: number,
                search?: string
            ): Promise<MaintenanceStatusesResponse>
            create(name: string): Promise<CreateMaintenanceStatusResponse>
            delete(id: number): Promise<DeleteMaintenanceStatusResponse>
            update(
                id: number,
                name: string
            ): Promise<UpdateMaintenanceStatusResponse>
            get(id: number): Promise<GetMaintenanceStatusResponse>
        }
        products: {
            getAllProducts(page?: number, limit?: number): Promise<ProductsResponse>
            createProduct(
                name: string,
                categoryId: string,
                wholesaleWholesalePrice: number,
                wholesalePrice: number,
                sellingPrice: number
            ): Promise<CreateProductResponse>
            deleteProduct(productId: string): Promise<DeleteProductResponse>
            updateProduct(
                productId: string,
                name: string,
                categoryId: string,
                wholesaleWholesalePrice: number,
                wholesalePrice: number,
                sellingPrice: number
            ): Promise<UpdateProductResponse>
            getProduct(productId: string): Promise<GetProductResponse>
        }
        expenses: {
            getAllExpenses(page?: number, limit?: number): Promise<ExpensesResponse>
            createExpense(name: string, amount: number): Promise<CreateExpenseResponse>
            deleteExpense(expenseId: string): Promise<DeleteExpenseResponse>
            updateExpense(
                expenseId: string,
                name: string,
                amount: number
            ): Promise<UpdateExpenseResponse>
            getExpense(expenseId: string): Promise<GetExpenseResponse>
        }
        employees: {
            getAllEmployees(page?: number, limit?: number): Promise<EmployeesResponse>
            createEmployee(
                name: string,
                salary: number,
                shiftStart: string,
                shiftEnd: string
            ): Promise<CreateEmployeeResponse>
            deleteEmployee(employeeId: string): Promise<DeleteEmployeeResponse>
            updateEmployee(
                employeeId: string,
                name: string,
                salary: number,
                shiftStart: string,
                shiftEnd: string
            ): Promise<UpdateEmployeeResponse>
            getEmployee(employeeId: string): Promise<GetEmployeeResponse>
        }
        attendance: {
            getActive(date: string): Promise<ActiveAttendanceResponse>
            getReport(month: number, year: number): Promise<MonthlyReportResponse>
            mark(
                employeeId: string,
                date: string,
                action: "in" | "out",
                time: string
            ): Promise<MarkAttendanceResponse>
        }
        suppliers: {
            getAllSuppliers(page?: number, limit?: number): Promise<SuppliersResponse>
            createSupplier(
                name: string,
                phone: string,
                governorate: string,
                address: string
            ): Promise<CreateSupplierResponse>
            deleteSupplier(id: string): Promise<DeleteSupplierResponse>
            updateSupplier(
                id: string,
                name: string,
                phone: string,
                governorate: string,
                address: string
            ): Promise<UpdateSupplierResponse>
            getSupplier(id: string): Promise<GetSupplierResponse>
        }
        governorates: {
            getAll(): Promise<GovernoratesResponse>
        }
        invoicesPurchase: {
            getAll(
                page?: number,
                limit?: number,
                invoiceNo?: string,
                invoiceDate?: string,
                status?: InvoicePurchaseStatus,
                sortOrder?: InvoicePurchaseSortOrder
            ): Promise<InvoicesPurchaseResponse>
            get(id: string): Promise<GetInvoicePurchaseResponse>
            create(
                invoiceNo: string,
                invoiceDate: string,
                items: InvoicePurchaseSubmitItem[]
            ): Promise<CreateInvoicePurchaseResponse>
            update(
                id: string,
                invoiceNo: string,
                invoiceDate: string,
                items: InvoicePurchaseSubmitItem[]
            ): Promise<UpdateInvoicePurchaseResponse>
            deduct(
                invoiceId: string,
                categoryCode: string,
                amount: number
            ): Promise<PurchaseStockOperationResponse>
            closeCategory(
                invoiceId: string,
                categoryCode: string
            ): Promise<PurchaseStockOperationResponse>
            delete(id: string): Promise<DeleteInvoicePurchaseResponse>
        }
    }
}
