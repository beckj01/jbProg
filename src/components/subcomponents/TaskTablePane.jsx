const ROW_HEIGHT = 36
const HEADER_HEIGHT = 44

function formatShortDate(value) {
    if (!value) return "-"
    const d = new Date(value)
    if (Number.isNaN(d.getTime())) return String(value).slice(0, 10)
    return d.toLocaleDateString("en-AU", {day: "2-digit", month: "short", year: "2-digit"})
        .replace(/\s+/g, "-") // replace spaces with dashes
}

// FUTURE - this function eventually needs to be updated to read calendar data
function formatDurationDays(task) {
    const hours = task.remain_drtn_hr_cnt ?? task.target_drtn_hr_cnt
    if (hours === null || hours === undefined) return "-"
    const days = Number(hours) / 8
    return `${Number.isInteger(days) ? days : days.toFixed(1)}d`
}

// FUTURE - this function eventually needs to be updated to read calendar data
function formatFloatDays(hours) {
    if (hours === null || hours === undefined) return "-"
    const days = Number(hours) / 8
    return `${Number.isInteger(days) ? days : days.toFixed(1)}d`
}

export default function TaskTablePane ({
    tasks,
    selectedTaskId,
    onSelectTask,
    collapsed,
    onToggleCollapse, 
    onExpandOther, 
    otherCollapsed,
    tableScrollRef,
    onVerticalScroll,
}) {
    if (collapsed) {
        return (
            <div className="bg-grey-900 border border-gray-800 rounded-xl w-11 shrink-0 flex flex-col items-center py-3 gap-3">
                <button
                    type="button"
                    onClick={onToggleCollapse}
                    title="Expand Task Table"
                    className="text-xs text-gray-300 hover:text-indigo-400 p-1 rounded bg-gray-800 border border-gray-700 cursor-pointer"
                >
                    »
                </button>
                <span
                    className="text-[11px] font-semibold tracking-wider text-gray-400 select-none"
                    style={{ writingMode: "vertical-rl"}}
                >
                    Activities ({tasks.length})
                </span>
            </div>
        )
    }

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl flex flex-col min-w-[280px] h-full overflow-hidden">
            {/* Pane Header */}
            <div className="p-2 bg-gray-950/70 border-b border-gray-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold tracking-wider text-indigo-400 truncate">
                        Activities
                    </span>
                    <span className="text-[11px] text-gray-500 bg-gray-900 border border-gray-800 px-1.5 pt-0.5 rounded">
                        {tasks.length}
                    </span>
                </div>

                <div className="flex items-center gap-1.5">
                    {otherCollapsed && (
                        <button
                            type="button"
                            onClick={onExpandOther}
                            className="text-[11px] text-gray-400 hover:text-indigo-300 px-2 py-0.5 rounded bg-gray-800/80 border boder-gray-700 cursor-pointer"
                        >
                            Show Gantt
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        title="Collapse Task Table"
                        className="text-xs text-gray-400 hover:text-gray-200 px-2 py-0.5 rounded bg-gray-800/80 border border-gray-700 cursor-pointer"
                    >
                        «
                    </button>
                </div>
            </div>

            {/* Scrollable Table */}
            <div
                ref={tableScrollRef}
                onScroll={onVerticalScroll} 
                className="overflow-auto flex-1"
            >
                <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-gray-900 border-b border-gray-700
                        text-[11px] tracking-wider text-gray-400">
                        <tr style={{ height: `${HEADER_HEIGHT}px`}}>
                            <th className="px-2 font-semibold whitespace-nowrap w-28">Activity ID</th>
                            <th className="px-2 font-semibold min-w-[180px]">Activity Name</th>
                            <th className="px-2 font-semibold whitespace-nowrap text-center w-14">Dur</th>
                            <th className="px-2 font-semibold whitespace-nowrap text-center w-18">Start</th>
                            <th className="px-2 font-semibold whitespace-nowrap text-center w-18">Finish</th>
                            <th className="px-2 font-semibold text-center w-14">Total Float</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/70">
                        {tasks.map((task) => {
                            const isSelected = task.task_id == selectedTaskId
                            const startVal = task.act_start_date || task.early_start_date
                            const finishVal = task.act_end_date || task.early_end_date
                            const floatDays = task.total_float_hr_cnt != null ? Number(task.total_float_hr_cnt) / 8 : null
                            const isCritical = floatDays != null & floatDays<= 0
                            
                            return (
                                <tr
                                    key={task.task_id}
                                    onClick={() => onSelectTask(task.task_id)}
                                    style={{height:`${ROW_HEIGHT}px`}}
                                    className={`transition-colors cursor-pointer ${
                                        isSelected
                                            ? "bg-indigo-500/20 text-white"
                                            : "hover:bg-gray-800/70 text-gray-200"
                                    }`}
                                >
                                    <td className="px-1 font-mono text-[11px] text-indigo-300 max-w-[120px]">{task.task_code}</td>
                                    <td className="px-1 truncate max-w-[260px]" title={task.task_name}>{task.task_name}</td>
                                    <td className="px-1 text-center font-mono text-gray-300 whitespace-nowrap">{formatDurationDays(task)}</td>
                                    <td className="px-1 font-mono text-[11px] text-gray-300 whitespace-nowrap">{formatShortDate(startVal)}</td>
                                    <td className="px-1 font-mono text-[11px] text-gray-300 whitespace-nowrap">{formatShortDate(finishVal)}</td>
                                    <td className={`px-1 text-center font-mono whitespace-nowrap ${
                                        isCritical ? "text-rose-400 font-semibold" : "text-gray-300"
                                    }`}>{formatFloatDays(task.total_float_hr_cnt)}</td>

                                </tr>
                            )

                        })}
                    </tbody>
                </table>
            </div>

        </div>
    )
}