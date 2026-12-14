import {useState, useMemo} from 'react'

const TABS = [
    {id: "details", label: "Task Details"},
    {id: "relationships", label:"Relationships"},
    {id: "codes", label:"Codes"},
    {id: "resources", label:"Resources"},
]

function formatRelDate(value) {
    if (!value) return "-"
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return String(value).slice(0, 10)
    return d
        .toLocaleDateString("en-AU", {day: "2-digit", month:"short", year:"2-digit"})
        .replace(/\s+/g, "-")
}

function formatFloatDays(hours) {
    if (hours === null || hours === undefined) return "-"
    const days = Number(hours) / 8
    return `${Number.isInteger(days) ? days : days.toFixed(1)}d`
}

function getDateSortTimestamp(value, ascending) {
    if (!value) return ascending? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
    const time = new Date(value).getTime()
    if (Number.isNaN(time)) {
        return ascending ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY
    }
    return time
}


export default function TaskDetailsPane({task, onSelectTask, height=224, collapsed, onToggleCollapse }) {
    const [activeTab, setActiveTab] = useState("details")
    const [predSortAsc, setPredSortAsc] = useState(false) // default Desc
    const [succSortAsc, setSuccSortAsc] = useState(true) // default Asc
    
    //const predecessors = Array.isArray(task?.predecessors) ? task.predecessors : []
    //const successors = Array.isArray(task?.successors) ? task.successors : []

    const sortedPredecessors = useMemo(() => {
        const list = Array.isArray(task?.predecessors) ? [...task.predecessors] : []
        const dir = predSortAsc? 1 : -1
        return list.sort(
            (a, b) =>
                (getDateSortTimestamp(a.pred_early_end_date) -
                getDateSortTimestamp(b.pred_early_end_date)) * dir
            )
    }, [task?.predecessors, predSortAsc])

    const sortedSuccessors = useMemo(() => {
        const list = Array.isArray(task?.successors) ? [...task.successors] : []
        const dir = succSortAsc ? 1 : -1
        return list.sort(
            (a, b) =>
                (getDateSortTimestamp(a.succ_early_end_date) - 
                getDateSortTimestamp(b.succ_early_end_date)) * dir
        )
    }, [task?.successors, succSortAsc])


    if (collapsed) {
        return (
            <div className="bg-gray-900 border border-gray-800 rounded-xl px-4 py-2 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="font-semibold tracking-wider text-indigo-400">
                        Task Details
                    </span>
                    {task && (
                        <span className="text-gray-300 truncate">
                            {task.task_code} | {task.task_name}
                        </span>
                    )}
                </div>
                <button
                    type="button"
                    onClick={onToggleCollapse}
                    className="text-xs text-gray-300 hover:text-indigo-400 px-2 py-1 rounded bg-gray-800 border border-gray-700 cursor-pointer"
                >
                    Expand ▲
                </button>
            </div>
        )
    }


    return (
        <section 
        style={{height: `${height}px`}}
        className="bg-gray-900 border border-gray-800 rounded-xl flex flex-col h-56 shrink-0 overflow-hidden"
        >
            {/* Tab Bar */}
            <div className="px-3 bg-gray-950/70 border-b border-gray-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1 overflow-x-auto">
                    {TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                                activeTab === tab.id
                                    ? "border-indigo-400 text-indigo-300"
                                    : "border-transparent text-gray-400 hover:text-gray-200"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    {task && (
                        <span className="hidden sm:inline text-xs text-gray-400 font-mono truncate max-w-sm">
                            {task.task_code} | {task.task_name}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className="text-xs text-gray-400 hover:text-indigo-400 px-2 py-1 rounded bg-gray-800 border border-gray-700 cursor-pointer"
                    >
                        ▼
                    </button>
                </div>
            </div>


            {/* Tab Content */}
            <div className="p-4 overflow-auto flex-1 text-xs">
                {!task ? (
                    <div className="text-gray-500 py-6 text-center">
                        Select an activity to inspect
                    </div>
                ) : activeTab === "details" ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1">
                        <DetailField label="Status" value={task.status_code}/>
                        <DetailField label="Activity Type" value={task.task_type}/>
                        <DetailField label="Constraint Type" value={task.cstr_type}/>
                        <DetailField label="Constraint Date" value={task.cstr_date}/>
                        <DetailField label="Free Float (hrs)" value={task.free_float_hr_cnt}/>
                        <DetailField label="Total Float (hrs)" value={task.total_float_hr_cnt}/>
                        <DetailField label="Original Duration (hrs)" value={task.target_drtn_hr_cnt}/>
                        <DetailField label="Remaining Duration (hrs)" value={task.remain_drtn_hr_cnt}/>
                        <DetailField label="Budgeted Labour Units" value={task.target_work_qty}/>
                        <DetailField label="Actual Labour Units" value={task.act_work_qty}/>
                        <DetailField label="Remaining Labour Units" value={task.remain_work_qty}/>
                        <DetailField label="At Completion Labour Units" value={Number(task.act_work_qty || 0) + Number(task.remain_work_qty || 0)}/>
                    </div>

                ) : activeTab === "relationships" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="font-semibold text-gray-300 mb-2">
                                    Predecessors ({sortedPredecessors.length})
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => setPredSortAsc((prev) => !prev)}
                                    title="Toggle Predecessor finish date sort order"
                                    className="text-[11px] font-mono text-gray-300 hover:text-indigo-300 px-2 py-0.5
                                        rounded bg-gray-950 border border-gray-800 hover:border-indigo-500/40 cursor-pointer transition-colors"
                                >
                                    {predSortAsc ? "Asc ↑" : "Desc ↓"}
                                </button>
                            </div>
                            {sortedPredecessors.length === 0 ? (
                                <p className="text-gray-500">No Predecessors links</p>
                            ) : (
                                <ul className="space-y-1">
                                    {sortedPredecessors.map((rel) => {
                                        const floatDays = rel.pred_total_float_hr_cnt != null ? Number(rel.pred_total_float_hr_cnt) / 8 : null
                                        const isCritical = floatDays !== null && floatDays <= 0
                                        const relType = (rel.pred_type || "FS").slice(-2)
                                        
                                        return (
                                            <li
                                                key={rel.task_pred_id ?? `${rel.pred_task_id}-${rel.task_id}`}
                                                role="button"
                                                onClick={() => onSelectTask?.(rel.pred_task_id)}
                                                tabIndex={0}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault()
                                                        onSelectTask?.(rel.pred_task_id)
                                                    }
                                                }}
                                                title={`Jump to ${rel.pred_task_code || "Task #${rel.pred_task_id}"}`}
                                                className="bg-gray-950 border border-gray-800 rounded-lg px-3 py-1 flex items-center 
                                                    justify-between text-gray-200 cursor-pointer hover:bg-gray-900 transition-colors"
                                            >
                                                <span className="font-mono text-indigo-300 text-nowrap">
                                                    {rel.pred_task_code || `Task #${rel.pred_task_id}`}
                                                </span>
                                                <span className="text-gray-300 line-clamp-2 flex-1 mx-2 min-w-0 text-left">
                                                    {rel.pred_task_name || ""}
                                                </span>
                                                <div className="gap-2 font-mono text-[11px] whitespace-nowrap shrink-0 text-gray-400 mx-2">
                                                    <p className={`${relType === "SS" || relType === "SF" ? "text-gray-300 font-semibold" : ""}`}>
                                                        S:{formatRelDate(rel.pred_early_start_date)}
                                                    </p>
                                                    <p className={`${relType === "FS" || relType === "FF" ? "text-gray-300 font-semibold" : ""}`}>
                                                        F:{formatRelDate(rel.pred_early_end_date)}
                                                    </p>
                                                </div>
                                                <div className="text-[11px] whitespace-nowrap text-right">
                                                    <p className={isCritical ? "text-rose-400 font-semibold" : "text-gray-400"}>
                                                        TF: {formatFloatDays(rel.pred_total_float_hr_cnt)}
                                                    </p>
                                                    <p className="text-gray-400 font-mono">
                                                        {relType} | {rel.lag_hr_cnt ?? 0}h
                                                    </p>
                                                </div>
                                            </li>
                                        )
                                    })}
                                </ul>
                            )}
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <h4 className="font-semibold text-gray-300 mb-2">
                                    Successors ({sortedSuccessors.length})
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => setSuccSortAsc((prev) => !prev)}
                                    title="Toggle Successor finish date sort order"
                                    className="text-[11px] font-mono text-grya-300 hover:text-indigo-300 px-2 py-0.5 rounded
                                        bg-gray-950 border border-gray-800 hover:border-ingido-500/40 cursor-pointer transition colors"
                                >
                                    {succSortAsc ? "Asc ↑" : "Desc ↓"}
                                </button>
                            </div>
                            {sortedSuccessors.length === 0 ? (
                                <p className="text-gray-500">No Successors linked</p>
                            ) : (
                                <ul className="space-y-1">
                                    {sortedSuccessors.map((rel) => {
                                        const floatDays = rel.succ_total_float_hr_cnt != null ? Number(rel.succ_total_float_hr_cnt) / 8 : null
                                        const isCritical = floatDays !== null && floatDays <= 0
                                        const relType = (rel.pred_type || "FS").slice(-2)

                                        return (
                                            <li
                                                key={rel.task_pred_id ?? `${rel.pred_task_id}-${rel.task_id}`}
                                                role="button"
                                                onClick={() => onSelectTask?.(rel.task_id)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault()
                                                        onSelectTask?.(rel.task_id)
                                                    }
                                                }}
                                                title={`Jump to ${rel.succ_task_code || `Task #${rel.task_id}`}`}
                                                className="bg-gray-950 border border-gray-800 rounded-lg px-3 py-1 flex
                                                    items-center justify-between text-gray-200 cursor-pointer hover:bg-gray-900 transition-colors"
                                            >
                                                <span className="font-mono text-indigo-300 text-nowrap">
                                                    {rel.succ_task_code || `Task #${rel.task_id}`}
                                                </span>
                                                <span className="text-gray-300 line-clamp-2 flex-1 mx-2 min-w-0 text-left">
                                                    {rel.succ_task_name || ""}
                                                </span>
                                                <div className="gap-2 font-mono text-[11px] whitespace-nowrap shrink-0 text-gray-400 mx-2">
                                                    <p className={`${relType === "FS" || relType === "SS" ? "text-gray-300 font-semibold" : ""}`}>
                                                        S:{formatRelDate(rel.succ_early_start_date)}
                                                    </p>
                                                    <p className={`${relType === "FF" || relType === "SF" ? "text-gray-300 font-semibold" : ""}`}>
                                                        F:{formatRelDate(rel.succ_early_end_date)}
                                                    </p>
                                                </div>
                                                <div className="text-[11px] whitespace-nowrap text-right">
                                                    <p className={isCritical ? "text-rose-400 font-semibold" : "text-gray-400"}>
                                                        TF: {formatFloatDays(rel.succ_total_float_hr_cnt)}
                                                    </p>
                                                    <p className="text-gray-400 font-mono">
                                                        {relType} | {rel.lag_hr_cnt ?? 0}h
                                                    </p>
                                                </div>
                                            </li>
                                        )
                                })}
                                </ul>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="text-gray-400 py-4">
                        {activeTab} panel ready to connect once backend endpoints are added.
                    </div>
                )}
            </div>

        </section>
    )

}

function DetailField({label, value}) {
    return (
        <div className="bg-gray-950/70 border border-gray-800/90 rounded-lg px-3 py-2">
            <div className="text-[10px] tracking-wider text-gray-500">
                {label}
            </div>
            <div className="text-xs font-mono text-gray-200 mt-0.5 truncate">
                {value !== null && value !== undefined && value !== "" ? String(value) : "-"}
            </div>
        </div>
    )
}