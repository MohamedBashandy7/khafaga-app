import { useEffect, useState } from "react"

interface PaginationProps {
    currentPage: number
    totalPages: number
    total?: number
    onPageChange: (page: number) => void
    isRtl?: boolean
}

export default function Pagination({
    currentPage,
    totalPages,
    total = 0,
    onPageChange,
    isRtl = false
}: PaginationProps) {
    const groupSize = 5
    const safeTotalPages = Math.max(totalPages || 1, 1)
    const safePage = Math.min(Math.max(currentPage, 1), safeTotalPages)

    const [displayStart, setDisplayStart] = useState(1)

    useEffect(() => {
        const groupIndex = Math.floor((safePage - 1) / groupSize)
        setDisplayStart(groupIndex * groupSize + 1)
    }, [safePage])

    const startPage = Math.max(1, Math.min(displayStart, safeTotalPages))
    const endPage = Math.min(startPage + groupSize - 1, safeTotalPages)

    const pages = Array.from(
        { length: endPage - startPage + 1 },
        (_, index) => startPage + index
    )

    const hasPrevGroup = startPage > 1
    const hasNextGroup = endPage < safeTotalPages

    const handlePrevGroup = () => {
        if (hasPrevGroup) {
            setDisplayStart(Math.max(1, startPage - groupSize))
        }
    }

    const handleNextGroup = () => {
        if (hasNextGroup) {
            setDisplayStart(startPage + groupSize)
        }
    }

    const ChevronLeft = () => (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="m15 18-6-6 6-6" />
        </svg>
    )

    const ChevronRight = () => (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="m9 18 6-6-6-6" />
        </svg>
    )

    const PrevIcon = isRtl ? ChevronRight : ChevronLeft
    const NextIcon = isRtl ? ChevronLeft : ChevronRight

    const totalPagesContent = (
        <div className="whitespace-nowrap text-sm font-bold text-[#78716C]">
            إجمالي الصفحات:
            <span className="mr-2 font-extrabold text-[#0F766E]">
                {safeTotalPages.toLocaleString("en-US")}
            </span>
        </div>
    )

    const totalItemsContent = (
        <div className="whitespace-nowrap text-sm font-bold text-[#78716C]">
            إجمالي العناصر:
            <span className="mr-2 font-extrabold text-[#0F766E]">
                {total.toLocaleString("en-US")}
            </span>
        </div>
    )

    return (
        <div
            className="flex flex-wrap items-center justify-between gap-4 bg-transparent px-2 py-2"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            {isRtl ? totalPagesContent : totalItemsContent}

            <div className="flex items-center justify-center gap-2">
                <button
                    type="button"
                    onClick={handlePrevGroup}
                    disabled={!hasPrevGroup}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-all ${
                        hasPrevGroup
                            ? "cursor-pointer border-[#DAD2C7] bg-[#F6F3EC] text-[#57534E] hover:border-[#0F766E] hover:bg-[#CDEEE5] hover:text-[#0F766E]"
                            : "cursor-not-allowed border-[#EAE5DC] bg-[#FAF7F2] text-[#C4BDB3] opacity-60"
                    }`}
                >
                    <PrevIcon />
                </button>

                {pages.map(num => (
                    <button
                        type="button"
                        key={num}
                        onClick={() => onPageChange(num)}
                        className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-extrabold tabular-nums transition-all ${
                            currentPage === num
                                ? "cursor-default border-[#0F766E] bg-[#CDEEE5] text-[#0F766E]"
                                : "cursor-pointer border-[#DAD2C7] bg-white text-[#57534E] hover:border-[#0F766E] hover:bg-[#F6F3EC] hover:text-[#0F766E]"
                        }`}
                    >
                        {num.toLocaleString("en-US")}
                    </button>
                ))}

                <button
                    type="button"
                    onClick={handleNextGroup}
                    disabled={!hasNextGroup}
                    className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-all ${
                        hasNextGroup
                            ? "cursor-pointer border-[#DAD2C7] bg-[#F6F3EC] text-[#57534E] hover:border-[#0F766E] hover:bg-[#CDEEE5] hover:text-[#0F766E]"
                            : "cursor-not-allowed border-[#EAE5DC] bg-[#FAF7F2] text-[#C4BDB3] opacity-60"
                    }`}
                >
                    <NextIcon />
                </button>
            </div>

            {isRtl ? totalItemsContent : totalPagesContent}
        </div>
    )
}