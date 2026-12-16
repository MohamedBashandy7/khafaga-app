import { Outlet } from "react-router-dom"
import Header from "../shared/header"
import Footer from "../shared/footer"
import { useSidebar } from "../Hooks/useSidebar"
import Sidebar from "../shared/sidebar"

export default function MainLayout() {
    const { isSidebarOpen, toggleSidebar } = useSidebar()

    return (
        <>
            <style>{`
                .main-content {
                    scrollbar-width: thin;
                    scrollbar-color: #C8BFB3 #F7F2EA;
                    background: #FAF7F2;
                }

                .main-content::-webkit-scrollbar {
                    width: 7px;
                }

                .main-content::-webkit-scrollbar-track {
                    background: #F7F2EA;
                    border-radius: 8px;
                }

                .main-content::-webkit-scrollbar-thumb {
                    background: #C8BFB3;
                    border-radius: 8px;
                }

                .main-content::-webkit-scrollbar-thumb:hover {
                    background: #A89E91;
                }
            `}</style>

            <div
                className="grid h-screen overflow-hidden bg-[#FAF7F2]"
                style={{
                    gridTemplateRows: "repeat(9, minmax(0, 1fr))",
                    gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
                    fontFamily: "Cairo, Tahoma, sans-serif"
                }}
            >
                <div
                    className={`col-start-11 col-span-2 row-start-1 row-span-9 overflow-hidden border-l border-[#DAD2C7] bg-white transition-all duration-300 ease-in-out ${
                        isSidebarOpen
                            ? "translate-x-0 opacity-100"
                            : "translate-x-full opacity-0 pointer-events-none"
                    }`}
                >
                    <Sidebar />
                </div>

                <header
                    className={`col-start-1 row-start-1 z-[999] border-b border-[#DAD2C7] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-300 ease-in-out ${
                        isSidebarOpen ? "col-span-10" : "col-span-12"
                    }`}
                >
                    <Header toggleSidebar={toggleSidebar} />
                </header>

                <div
                    className={`col-start-1 row-start-9 border-t border-[#DAD2C7] bg-white transition-all duration-300 ease-in-out ${
                        isSidebarOpen ? "col-span-10" : "col-span-12"
                    }`}
                >
                    <Footer />
                </div>

                <main
                    className={`main-content relative col-start-1 row-start-2 row-span-7 overflow-y-auto p-6 transition-all duration-300 ease-in-out ${
                        isSidebarOpen ? "col-span-10" : "col-span-12"
                    }`}
                >
                    <Outlet />
                </main>
            </div>
        </>
    )
}