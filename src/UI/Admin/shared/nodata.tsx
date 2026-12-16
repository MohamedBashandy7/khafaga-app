
interface NoDataProps {
    icon: React.ReactNode
    message: string
}

export default function NoData({ icon, message }: NoDataProps) {
    return (
        <div
            className="flex flex-col items-center justify-center py-12"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#F6F3EC] text-[#A8A29E]">
                {icon}
            </div>

            <p className="text-lg font-extrabold text-[#57534E]">
                {message}
            </p>
        </div>
    )
}
