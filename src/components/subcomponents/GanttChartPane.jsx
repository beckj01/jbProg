import {useMemo, useState, useRef} from 'react'

const ROW_HEIGHT = 36
const HEADER_HEIGHT = 44
const MS_PER_DAY = 1000 * 60 * 60 * 24

function parseDateSafe(value) {
     if(!value) return null
     const d = new Date(value)
     return Number.isNaN(d.getTime()) ? null :d
}

function getTaskBarDates(task) {
    const start = parseDateSafe(task.act_start_date) || parseDateSafe(task.early_start_date)
    const rawFinish = parseDateSafe(task.act_end_date) || parseDateSafe(task.early_end_date)

    if (!start && !rawFinish) return {start:null, finish:null}
    const effectiveStart = start || rawFinish
    let effectiveFinish = rawFinish || effectiveStart
    if (effectiveFinish <= effectiveStart) {
        effectiveFinish = new Date(effectiveStart.getTime() + MS_PER_DAY) 
    } 
    return {start: effectiveStart, finish: effectiveFinish}
}

export default function GanttChartPane({
    tasks,
    selectedTaskId, 
    onSelectTask,
    collapsed, 
    onToggleCollapse, 
    onExpandOther, 
    otherCollapsed,
    ganttScrollRef,
    onVerticalScroll,
}) {
    const [pxPerDay, setPxPerDay] = useState(14)
    const localScrollRef = useRef(null)
    const scrollContainerRef = ganttScrollRef || localScrollRef

    const {timelineStart, totalDays, ticks} = useMemo(() => {
        let minDate = null
        let maxDate = null

        for (const t of tasks) {
            const {start, finish} = getTaskBarDates(t)
            if (start && (!minDate || start < minDate)) minDate = start
            if (finish && (!maxDate || finish > maxDate)) maxDate = finish
        }

        if (!minDate || !maxDate) {
            const now = new Date()
            minDate = new Date(now.getFullYear(), now.getMonth(), 1)
            maxDate = new Date(now.getFullYear(), now.getMonth() + 2, 0)
        }

        const paddedStart = new Date(Date.UTC(minDate.getUTCFullYear(), minDate.getUTCMonth(), minDate.getUTCDate() - 7))
        const paddedEnd = new Date(Date.UTC(maxDate.getUTCFullYear(), maxDate.getUTCMonth(), maxDate.getUTCDate() + 14))

        const days = Math.max(14, Math.ceil((paddedEnd - paddedStart) / MS_PER_DAY))
        const generatedTicks = []

        if (pxPerDay < 8) {
            // Monthly headings when zoomed out below 8 px/day
            let year = paddedStart.getUTCFullYear()
            let month = paddedStart.getUTCMonth()
            const endTime = paddedEnd.getTime()

            while (true) {
                const monthStart = new Date(Date.UTC(year, month, 1))
                if (monthStart.getTime() > endTime) break

                const offsetDays = Math.max(0, (monthStart - paddedStart) / MS_PER_DAY)
                const monthShort = monthStart.toLocaleDateString("en-AU", {month: "short", timeZone: "UTC"})
                const yearShort = monthStart.toLocaleDateString("en-AU", {year: "2-digit", timeZone: "UTC"})
                const monthStr = pxPerDay < 2 ? monthShort.slice(0, 1) : monthShort
                
                generatedTicks.push({
                    offsetDays, 
                    label: `${monthStr}${yearShort}`,
                })
            

                month += 1
                if (month > 11) {
                    month = 0
                    year +=1
                }
            }
            
        } else {
            // Weekly headings at or above 8 px/day
            for (let d = 0; d<days; d +=7) {
                const tickDate = new Date(paddedStart.getTime() + d * MS_PER_DAY)
                generatedTicks.push({
                    offsetDays: d,
                    label: tickDate.toLocaleDateString("en-AU", {
                        day: "2-digit", 
                        month: "short", 
                        year: "2-digit", 
                        timeZone: "UTC",
                    })
                })
            }
        }

        return {timelineStart: paddedStart, totalDays: days, ticks: generatedTicks}

    }, [tasks, pxPerDay])


    const canvasWidth = totalDays * pxPerDay
    const handleZoom = (delta) => {
        const newDelta = pxPerDay > 8 ? delta * 3 : delta
        setPxPerDay((prev) => Math.min(42, Math.max(1, prev + newDelta)))
    }
    const handleScrollBy = (px) => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollBy({left: px, behaivior: "smooth"})
        }
    }

    if (collapsed) {
        return (
            <div className="bg-gray-900 border border-gray-800 rounded-xl w-11 shrink-0 flex 
                flex-col items-center py-3 gap-3">
                <button
                    type="button"
                    onClick={onToggleCollapse}
                    title="Expand Gantt Chart"
                    className="text-xs text-gray-300 hover:text-indigo-400 p-1 rounded 
                        bg-gray-800 border border-gray-700 cursor-pointer"
                >
                    «
                </button>
                <span
                    className="text-[11px] font-semibold tracking-wider uppsercase text-gray-400 select-none"
                    style={{writingMode: "vertical-rl"}}
                >
                    Gantt Chart
                </span>
            </div>
        )
    }

    return (
        <div className="bg-gray-900 border border-gray-800 rounded-xl flex flex-col flex-1 min-w-[240px] h-full overflow-hidden">
        {/* Gantt Toolbar */}
        <div className="px-3 py-2 bg-gray-950/70 border-b border-gray-700 flex items-center justify-between gap-2 shrink-0 flex-wrap">
            <div className="flex items-center gap-2">
                <span className="text-xs font-semibold tracking-wider text-indigo-400">
                    Gantt
                </span>
                <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-lg px-1 py-0.5">
                    <button
                        type="button"
                        onClick={() => handleZoom(-1)}
                        title="Zoom Out"
                        className="text-xs text-gray-300 hover:text-white px-1.5 cursor-pointer"
                    >
                        -
                    </button>
                    <span className="text-[11px] text-gray-400 px-1 font-mono">{pxPerDay}px/d</span>
                    <button
                        type="button"
                        onClick={() => handleZoom(1)}
                        title="Zoom In"
                        className="text-xs text-gray-300 hover:text-white px-1.5 cursor-pointer"
                    >
                        +
                    </button>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => handleScrollBy(-240)}
                        title="Scroll Left"
                        className="text-xs text-gray-400 hover:text-indigo-300 px-2 py-0.5 rounded bg-gray-800/80 border border-gray-700 cursor-pointer"
                    >
                        ← Earlier
                    </button>
                    <button
                        type="button"
                        onClick={() => handleScrollBy(240)}
                        title="Scroll Right"
                        className="text-xs text-gray-400 hover:text-indigo-300 px-2 py-0.5 rounded bg-gray-800/80 border border-gray-700 cursor-pointer"
                    >
                        Later →
                    </button>
                </div>
            </div>

            <div className="flex items-center gap-1.5">
                {otherCollapsed && (
                    <button
                        type="button"
                        onClick={onExpandOther}
                        className="text-[11px] text-gray-400 hover:text-indigo-300 px-2 py-0.5 rounded bg-gray-800/80 border border-gray-700 cursor-pointer"
                    >
                        Show Table
                    </button>
                )}
                <button
                    type="button"
                    onClick={onToggleCollapse}
                    title="Collapse Gantt Chart"
                    className="text-xs text-gray-400 hover:text-gray-200 px-2 py-0.5 rounded bg-gray-800/80 border border-gray-700 cursor-pointer"
                >
                    »
                </button>
            </div>
        </div>


        {/* Horizontally & Vertically Scrollable Timeline */}
        <div ref={scrollContainerRef} onScroll={onVerticalScroll} className="overflow-auto flex-1 relative">
            <div style={{width: `${canvasWidth}px`, minHeight: "100%"}} className="relative">
                {/* Time Axis Header */}
                <div style={{height: `${HEADER_HEIGHT}px`}} 
                    className="sticky top-0 z-10 bg-gray-900 border-b border-gray-800 relative flex items-center"
                >
                    {ticks.map((tick) => (
                        <div
                            key={tick.offsetDays}
                            style={{left: `${tick.offsetDays * pxPerDay}px`}}
                            className="absolute top-0 bottom-0 border-l border-gray-800 pl-1.5 flex
                                items-center text-[11px] font-mono text-gray-400 whitespace-nowarp select-none"
                        >
                            {tick.label}
                        </div>
                    ))}
                </div>

                {/* Grid Lines & Task Bars */}
                <div className="relative">
                    {ticks.map((tick) => (
                        <div
                            key={`grid-${tick.offsetDays}`}
                            style={{left: `${tick.offsetDays * pxPerDay}px`, top: 0, bottom: 0}}
                            className="absolute border-l border-gray-800/40 pointer-events-none"
                        />
                    ))}

                    {tasks.map((task) => {
                        const isSelected = task.task_id === selectedTaskId
                        const {start, finish} = getTaskBarDates(task)
                        const floatDays = task.total_float_hr_cnt != null ? Number(task.total_float_hr_cnt) / 8 : null
                        const isCritical = floatDays !== null && floatDays <= 0

                        let leftPx = 0
                        let widthPx = 0
                        if (start && finish) {
                            const startOffsetDays = Math.max(0, (start - timelineStart) / MS_PER_DAY)
                            const durationDays = Math.max(0.5, (finish - start) / MS_PER_DAY)
                            leftPx = startOffsetDays * pxPerDay
                            widthPx = Math.max(8, durationDays * pxPerDay)
                        }

                        return (
                            <div
                                key={task.task_id}
                                onClick={() => onSelectTask(task.task_id)}
                                style={{height: `${ROW_HEIGHT}px`}}
                                className={`relative border-b border-gray-800/70 cursor-pointer ${
                                    isSelected ? "bg-indigo-500/15" : "hover:bg-gray-800/40"
                                }`}
                            >
                                {start && finish && (
                                    <div
                                        style={{left: `${leftPx}px`, width: `${widthPx}px`, top: "8px",}}
                                        title={`${task.task_code}: ${task.task_name}`}
                                        className={`absolute h-5 rounded-md px-2 flex items-center text-[11px] 
                                            font-medium truncate shadow-sm transition-all ${
                                            isCritical
                                                ? "bg-rose-500/80 text-white border border-rose-400/50"
                                                : "bg-indigo-500/80 text-white border border-indigo-400/50"
                                        } ${isSelected ? "ring-2 ring-amber-300" : ""}`}
                                    >
                                        {widthPx > 45 ? task.task_code : ""}
                                    </div>
                                )}
                            </div>
                        )

                    })}


                </div>

            </div>
        </div>


        </div>
    )




}