import { HashRouter } from "react-router-dom"

import Loader from "./Admin/shared/loading"
import AppRouter from "./Admin/router/AppRouter"
import AuthGate from "./Admin/router/AuthGate"

import { LoadingProvider } from "./Admin/Providers/Loading/LoadingProvider"
import AuthProvider from "./Admin/Providers/Auth/AuthProvider"
import CategoriesProvider from "./Admin/Providers/Categories/CategoriesProvider"
import ProductsProvider from "./Admin/Providers/Products/ProductsProvider"
import ExpensesProvider from "./Admin/Providers/Expenses/ExpensesProvider"
import EmployeesProvider from "./Admin/Providers/Employees/EmployeesProvider"
import DailyAttendanceProvider from "./Admin/Providers/Attendance/DailyAttendanceProvider"
import AttendanceReportProvider from "./Admin/Providers/Attendance/AttendanceReportProvider"
import SuppliersProvider from "./Admin/Providers/Suppliers/SuppliersProvider"
import InvoicesPurchaseProvider from "./Admin/Providers/Invoices/Purchase/PurchaseProvider"
import WorkersProvider from "./Admin/Providers/Workers/WorkersProvider"
import DevicesProvider from "./Admin/Providers/Devices/DevicesProvider"
import CompaniesProvider from "./Admin/Providers/Companies/CompaniesProvider"
import MaintenanceStatusesProvider from "./Admin/Providers/MaintenanceStatuses/MaintenanceStatusesProvider"

export default function App() {
    return (
        <LoadingProvider>
            <HashRouter>
                <AuthProvider>
                    <CategoriesProvider>
                        <ProductsProvider>
                            <ExpensesProvider>
                                <EmployeesProvider>
                                    <DailyAttendanceProvider>
                                        <AttendanceReportProvider>
                                            <InvoicesPurchaseProvider>
                                                <SuppliersProvider>
                                                    <WorkersProvider>
                                                        <DevicesProvider>
                                                            <CompaniesProvider>
                                                                <MaintenanceStatusesProvider>
                                                                    <Loader />
                                                                    <AuthGate>
                                                                        <AppRouter />
                                                                    </AuthGate>
                                                                </MaintenanceStatusesProvider>
                                                            </CompaniesProvider>
                                                        </DevicesProvider>
                                                    </WorkersProvider>
                                                </SuppliersProvider>
                                            </InvoicesPurchaseProvider>
                                        </AttendanceReportProvider>
                                    </DailyAttendanceProvider>
                                </EmployeesProvider>
                            </ExpensesProvider>
                        </ProductsProvider>
                    </CategoriesProvider>
                </AuthProvider>
            </HashRouter>
        </LoadingProvider>
    )
}