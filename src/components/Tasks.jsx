import{useEffect, useMemo, useRef, useState} from 'react'
import {scheduleAPI, userAPI} from "../services/api"
import TaskTablePane from "./subcomponents/TaskTablePane"
import GanttChartPane from './subcomponents/GanttChartPane'
import TaskDetailsPane from './subcomponents/TaskDetailsPane'


export default function TasksView() {
    const [projects, setProjects] = useState([])
    const [selectedProjId, setSelectedProjId] = useState("")
    const [searchQuery, setSearchQuery] = useState("")
    const [tasks, setTasks] = useState([])
    const [selectedTaskId, setSelectedTaskId] = useState(null)
    const [user, setUser] = useState(null)

    const [loading, setLoading] = useState(true)
    const[error, setError] = useState(null)

    // Split & collapse states
    const [splitPercent, setSplitPercent] = useState(52)
    const [tableCollapsed, setTableCollapsed] = useState(false)
    const [ganttCollapsed, setGanttCollapsed] = useState(false)
    const [detailsHeight, setDetailsHeight] = useState(224)
    const [detailsCollapsed, setDetailsCollapsed] = useState(false)
    
    const outerContainerRef = useRef(null)
    const splitContainerRef = useRef(null)
    const isDraggingRef = useRef(false)
    const detailsDraggingRef = useRef(false)

    // syncronized vertical scrolling controls
    const tableScrollRef = useRef(null)
    const ganttScrollRef = useRef(null)
    const syncingScourceRef = useRef(null)
    const lastScrollTopRef = useRef(0)


    useEffect(() => {
        let active = true
        async function init() {
            try {
                setLoading(true)
                const [userData, projList] = await Promise.all([
                    userAPI.getCurrentUser(), 
                    scheduleAPI.getProjects("", 100, 0),
                ])
                if (!active) return
                setUser(userData)
                setProjects(Array.isArray(projList) ? projList : [])
            } catch (err) {
                if (active) setError(err.message || "Failed to load schedule metadata")
            } finally {
                if (active) setLoading(false)
            }
        }

        init()
        return () => {
            active = false
        }
    }, [])
    

    const userPerms = user?.permissions ? user.permissions.map(p => p.name): []
    const hasReadAccess = userPerms.includes("admin") || userPerms.includes("planner") || userPerms.includes("read")

    useEffect(() => {
        if (!hasReadAccess) return
        let active = true
        async function loadTasks() {
            try{
                setError(null)
                const taskList = await scheduleAPI.getTasks({
                    projId: selectedProjId || null,
                    search: searchQuery.trim(),
                    limit: 500, 
                    skip: 0,
                })
                if (!active) return
                const safeList = Array.isArray(taskList) ? taskList: []
                setTasks(safeList)
                setSelectedTaskId((prev) => 
                    safeList.some((t) => t.task_id === prev) ? prev : safeList[0]?.task_id ?? null
                )
            } catch (err) {
                if (active) setError(err.message || "Failed to load tasks.")
            }
        }

        loadTasks()
        return () => {
            active = false
        }
    }, [hasReadAccess, selectedProjId, searchQuery])


    // when expanding or collapsing sync the scroll position to the stored position
    const syncScrollToLastPosition = () => {
        const targetTop = lastScrollTopRef.current
        requestAnimationFrame(() => {
            for (const el of [tableScrollRef.current, ganttScrollRef.current]) {
                if (el && Math.abs(el.scrollTop - targetTop) > 0.5) {
                    syncingScourceRef.current = "sync"
                    el.scrollTop = targetTop
                }
            }
            requestAnimationFrame(() => {
                if (syncingScourceRef.current === "sync") {
                    syncingScourceRef.current = null
                }
            })
        })
    }

    // handle the syncronization of vertical scrolling between the table table pane & the gantt chart pane
    const handleVerticalScroll = (source) => (e) => {
        const sourceEl = e.currentTarget
        lastScrollTopRef.current = sourceEl.scrollTop

        const targetEl = source === "table" ? ganttScrollRef.current : tableScrollRef.current
        if (!targetEl) return
        
        // if this scroll event was caused by programmatic syncing from the other pane, clear lock and skip
        if (syncingScourceRef.current && syncingScourceRef.current !== source) {
            syncingScourceRef.current = null
            return
        }

        if (Math.abs(targetEl.scrollTop - sourceEl.scrollTop) > 0.5) {
            syncingScourceRef.current = source
            targetEl.scrollTop = sourceEl.scrollTop
            requestAnimationFrame(() => {
                if (syncingScourceRef.current === source) {
                    syncingScourceRef.current = null
                }
            })
        }
    }

    useEffect(() => {
        syncScrollToLastPosition()
    }, [tableCollapsed, ganttCollapsed])

    // move the screen vertical position to a selected task - used when navigating through pred/succs
    const handleSelectTask = (taskId) => {
        setSelectedTaskId(taskId)
        const idx = tasks.findIndex((t) => t.task_id === taskId)
        if (idx === -1) return
        
        const rowHeight = 36
        const targetTop = Math.max(0, idx * rowHeight - rowHeight * 2)
        lastScrollTopRef.current = targetTop

        requestAnimationFrame(() => {
            for (const el of [tableScrollRef.current, ganttScrollRef.current]) {
                if (el) {
                    syncingScourceRef.current = "sync"
                    el.scrollTop = targetTop
                }
            }

            requestAnimationFrame(() => {
                if (syncingScourceRef.current === "sync") {
                    syncingScourceRef.current = null
                }
            })
        })
    }

    // drag-to-resize handler between Task Table and Gantt Chart
    useEffect(() => {
        const handleMouseMove = (e) => {
            if (isDraggingRef.current && splitContainerRef.current) {
                const rect = splitContainerRef.current.getBoundingClientRect()
                const rawPercent = ((e.clientX - rect.left) / rect.width) * 100
                const clamped = Math.min(80, Math.max(22, rawPercent))
                setSplitPercent(clamped)
            }
        
            if (detailsDraggingRef.current && outerContainerRef.current) {
                const containerRect = outerContainerRef.current.getBoundingClientRect()
                const rawHeight = containerRect.bottom - e.clientY
                const maxHeight = Math.max(180, containerRect.height * 0.65)
                const clampedHeight = Math.min(maxHeight, Math.max(120, rawHeight))
                setDetailsHeight(Math.round(clampedHeight))
            }
        }

        const handleMouseUp = () => {
            isDraggingRef.current = false
            detailsDraggingRef.current = false
            document.body.style.cursor = ""
        }

        window.addEventListener("mousemove", handleMouseMove)
        window.addEventListener("mouseup", handleMouseUp)
        return () => {
            window.removeEventListener("mousemove", handleMouseMove)
            window.removeEventListener("mouseup", handleMouseUp)
        }
    }, [])

    const startDetailsDragging = () => {
        if (detailsCollapsed) return
        detailsDraggingRef.current = true
        document.body.style.cursor = "row-resize"
    }

    const startDragging = () => {
        if (tableCollapsed || ganttCollapsed) return
        isDraggingRef.current = true
        document.body.style.cursor = "col-resize"
    }

    const selectedTask = useMemo(
        () => tasks.find((t) => t.task_id === selectedTaskId) || null,
        [tasks, selectedTaskId]
    )

    if (loading) {
        return <div className="text-center py-20 text-gray-400">Loading Schedule Tasks...</div>
    }

    if (!hasReadAccess) {
        return (
            <div className="max-w-6xl mx-auto">
                <div className="bg-gray-900 border border-amber-500/30 rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-amber-400">Access Restricted</h2>
                    <p className="text-sm text-gray-400 mt-1">
                        You need <span className="text-gray-200 font-medium">read</span>,{" "}
                        <span className="text-gray-200 font-medium">planner</span>, or{" "}
                        <span className="text-gray-200 font-medium">admin</span> permission to view schedule tasks
                    </p>
                </div>
            </div>
        )
    }


    return (
        <div
            ref = {outerContainerRef} 
            className="max-w-[1600px] mx-auto flex flex-col gap-2 h-[calc(100vh-110px)]"
        >
            {/* Top Controls Bar*/}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shrink-0">
                <div>
                    <h2 className="text-lg font-bold text-gray-100">Tasks</h2>
                    <p className="text-xs text-gray-500">Select row or bar to view task details</p>
                </div>
            
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        value = {selectedProjId}
                        onChange = {(e) => setSelectedProjId(e.target.value)}
                        className="bg-gray-950 border border-gray-800 focus:border-indigo-500 focus:outline-none
                            rounded-xl px-3 py-1.5 text-xs text-gray-200"
                    >
                        <option value="">All Projects</option>
                        {projects.map((proj) => (
                            <option key={proj.proj_id} value={proj.proj_id}>
                                {proj.proj_id ? `${proj.project_id} - ` : ""}
                                {proj.proj_name}
                            </option>
                        ))}
                    </select>
                    
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search Task id or name..."
                        className="bg-gray-950 border border-gray-800 focus:border-indigo-500 
                            focus:outline-none rounded-xl px-3 py-1.5 text-xs text-gray-100 placeholder-gray-600 w-52"
                    />
                </div>
            </div>

            {error && (
                <div className="bg-red-950/40 border border-red-800/60 text-red-300 rounded-xl p-4 text-xs shrink-0">
                    {error}
                </div>
            )}

            {/* Top Split: Section 1 (table) + Splitter + Section 2 (Gantt) */}
            <div ref={splitContainerRef} className="flex flex-1 min-h-0 gap-1.5 overflow-hidden">    
                <div style={!tableCollapsed && !ganttCollapsed ? {width: `${splitPercent}%`}: undefined} 
                    className={`h-full ${tableCollapsed ? "w-11 shrink-0" : ganttCollapsed ? "flex-1 min-w-[280px]" : "min-w-[280px]"}`}
                >
                    <TaskTablePane
                        tasks={tasks}
                        selectedTaskId={selectedTaskId}
                        onSelectTask={handleSelectTask}
                        collapsed={tableCollapsed}
                        onToggleCollapse={() => setTableCollapsed((c) => !c)}
                        onExpandOther={() => {
                            setGanttCollapsed(false)
                            setTableCollapsed(false)
                        }}
                        otherCollapsed={ganttCollapsed}
                        tableScrollRef={tableScrollRef}
                        onVerticalScroll={handleVerticalScroll("table")}
                    />
                </div>

                {/* Draggable Splitter Handle */}
                {!tableCollapsed && !ganttCollapsed && (
                    <div
                        onMouseDown={startDragging}
                        title="Drag to resize split"
                        className="w-2 hover:w-2.5 bg-gray-800/70 hover:bg-indigo-500/70 rounded-full cursor-col-resize 
                            transition-all shrink-0 self-stretch"
                    />
                )}

                <div className={`h-full ${ganttCollapsed ? "w-11 shrink-0" : "flex-1 min-w-[240px]"}`}>
                    <GanttChartPane
                        tasks={tasks}
                        selectedTaskId={selectedTaskId}
                        onSelectTask={handleSelectTask}
                        collapsed={ganttCollapsed}
                        onToggleCollapse={() => setGanttCollapsed((c) => !c)}
                        onExpandOther={() => {
                            setTableCollapsed(false)
                            setGanttCollapsed(false)
                        }}
                        otherCollapsed={tableCollapsed}
                        ganttScrollRef={ganttScrollRef}
                        onVerticalScroll={handleVerticalScroll("gantt")}
                    />
                </div>
                
            </div>

            {/* Horizontal Draggable Splitter for Task Details */}
            {!detailsCollapsed && (
                <div
                    onMouseDown={startDetailsDragging}
                    title="Drag to resize task details pane"
                    className="h-2 hover:h-2.5 bg-gray-800/70 hover:bg-indigo-500/70 rounded-full cursor-row-resize
                        trainsition-all shrink-0 w-full"
                />
            )}

            {/* Bottom Section 3: Collapsible Tabbed Details */}
            <TaskDetailsPane
                task={selectedTask}
                onSelectTask={handleSelectTask}
                height={detailsHeight}
                collapsed={detailsCollapsed}
                onToggleCollapse={() => setDetailsCollapsed((c) => !c)}
            />

        </div>
    )






}