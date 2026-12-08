import {useEffect, useMemo, useState} from 'react'
import {scheduleAPI, userAPI} from '../services/api'



// helper function to convert date for display purpose
function formatDate(value) {
    if (!value) return "-"
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return String(value)
    return parsed.toLocaleDateString("en-AU", {
        year: "numeric", 
        month: "short", 
        day: "2-digit",
    })
}

// helper function to convert date to YYYY-MM format for month filtering
function toInputMonth(value) {
    if (!value) return ""
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return String(value).slice(0, 7)
    return parsed.toISOString().slice(0, 7)
}



export default function ProjectsView() {
    const [projects, setProjects] = useState([])
    const [user, setUser] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [deletingId, setDeletingId] = useState(null)

    const [projIdFilter, setProjIdFilter] = useState("")
    const [projNameFilter, setProjNameFilter] = useState("")
    const [dataDateFilter, setDataDateFilter] = useState("")


    // get projects data and user-permission data on mount
    const loadData = async() => {
        try {
            setLoading(true)
            const [userData, projectData] = await Promise.all([
                userAPI.getCurrentUser(),
                scheduleAPI.getProjects()
            ])
            setUser(userData)
            setProjects(projectData)

        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [])

    // check if current user has view and or delete permissions
    const userPerms = user?.permissions ? user.permissions.map(p => p.name): []
    const hasReadAccess = userPerms.includes("admin") || userPerms.includes("planner") || userPerms.includes("read")
    const hasDeleteAccess = userPerms.includes("admin") || userPerms.includes("planner")


    const filteredProjects = useMemo(() => {
        return projects.filter((project) => {
            const idText = String(project.project_id ?? "").toLowerCase()
            const nameText = String(project.proj_name ?? "").toLowerCase()
            const recalcDate = toInputMonth(project.last_recalc_date)

            if (projIdFilter.trim() && !idText.includes(projIdFilter.trim().toLowerCase())) {
                return false
            }

            if (projNameFilter.trim() && !nameText.includes(projNameFilter.trim().toLowerCase())) {
                return false
            }
            
            if (dataDateFilter && recalcDate !== dataDateFilter) {
                return false
            }
            return true
        })
    }, [projects, projIdFilter, projNameFilter, dataDateFilter])


    const clearFilters = () => {
        setProjIdFilter("")
        setProjNameFilter("")
        setDataDateFilter("")
    }

    const handleDeleteProject = async (project) => {
        if (!hasDeleteAccess || deletingId !== null) return

        const lbl_projId = project.project_id || `${project.proj_id}`
        const lbl_name = project.proj_name || ""
        const confirmed = window.confirm(`Are you sure you want to delete project: ${lbl_projId} - ${lbl_name}?`)
        if (!confirmed) return

        setDeletingId(project.proj_id)
        setError(null)

        try {
            await scheduleAPI.delete(project.proj_id)
            setProjects((prev) => prev.filter((item) => item.proj_id !== project.proj_id))
        } catch(err) {
            setError(err.message || "Failed to delete project")
        } finally {
            setDeletingId(null)
        }
    }


    if (loading) return <div className="text-center py-20 text-gray-400">Loading Projects...</div>
    if (error) return <div className="test-center py-20 text-red-400">Error: {error}</div>

    if (!hasReadAccess) {
        return (
            <div className="max-w-6xl mx-auto">
                <div className="bg-gray-900 border border-amber-500/30 rounded-2xl p-6">
                    <h2 className="text-lg font-semibold text-amber-400">Access Restricted</h2>
                    <p className="text-sm text-gray-400 mt-1">
                        You need <span className="text-gray-200 font-medium">read</span>,{" "}
                        <span className="text-gray-200 font-medium">planner</span>, or{" "}
                        <span className="text-gray-200 font-medium">admin</span> permission to view schedule projects.
                    </p>
                </div>
            </div>
        )
    }


    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {/* HEADER */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                    <h2 className="text-2xl font-bold text-gray-100">Schedule Projects</h2>
                    <p className="text-sm text-gray-500">Imported P6 projects</p>
                </div>
                <div className="text-xs text-gray-400 bg-gray-900 border border-gray-800 px-3 py-1 rounded-lg self-start sm:self-auto">
                    Showing <span className="text-indigo-400 font-bold">{filteredProjects.length}</span> of{" "}
                    <span className="text-gray-200 font-semibold">{projects.length}</span> projects
                </div>
            </div>

            {/* FILTER BAR*/}
            <section className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div>
                        <label htmlFor="proj-id-filter" className="block text-xs font-medium text-gray-400 mb-1">
                            Proj ID
                        </label>
                        <input
                            id="proj-id-filter"
                            type="text"
                            value={projIdFilter}
                            onChange={(e) => setProjIdFilter(e.target.value)}
                            placeholder="e.g. PRJ-001"
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500
                                focusLoutline-none rounded-xl p-2 text-sm text-gray-100 placeholder-gray-600"
                        />
                    </div>

                    <div>
                        <label htmlFor="proj-name-filter" className="block text-xs font-medium text-gray-400 mb-1">
                            Proj Name
                        </label>
                        <input
                            id="proj-name-filter"
                            type="text"
                            value={projNameFilter}
                            onChange={(e) => setProjNameFilter(e.target.value)}
                            placeholder="Search project name..."
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500
                                focusLoutline-none rounded-xl p-2 text-sm text-gray-100 placeholder-gray-600"
                        />
                    </div>

                    <div>
                        <label htmlFor="data-date-filter" className="block text-xs font-medium text-gray-400 mb-1">
                            Data Date (month)
                        </label>
                        <input
                            id="data-date-filter"
                            type="month"
                            value={dataDateFilter}
                            onChange={(e) => setDataDateFilter(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500
                                focusLoutline-none rounded-xl p-2 text-sm text-gray-100 placeholder-gray-600"
                        />
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="w-full md:w-auto px-4 py-2 text-sm font-medium bg-gray-800 hover:bg-rose-950/40 hover:border-rose-800 
                                text-gray-200 rounded-xl border border-gray-700 transition-colors cursor-pointer"
                        >
                            Clear Filters
                        </button>
                    </div>

                </div>
            </section>

            {error && (
                <div className="bg-red-950/40 border border-red-800/60 text-red-300 rounded-2xl p-4 text-sm">
                    {error}
                </div>
            )}

            
            <div className="flex flex-col gap-3">
                {filteredProjects.map((project) => (
                    <article
                        key={project.proj_id}
                        className="bg-gray-900 hover:bg-gray-900/90 border border-gray-800 hover:border-gray-600
                            rounded-2xl p-4 transition-colors shadow-sm"
                    >
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            {/* Left: Project ID Badge + Project Name */}
                            <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-semibold
                                            bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                                        {project.project_id || `ID #${project.proj_id}`}
                                    </span>
                                    <span className="text-xs text-gray-500">DB #{project.proj_id}</span>
                                </div>
                                <h3 className="text-base font-semibold text-gray-100 truncate">
                                    {project.proj_name}
                                </h3>
                            </div>

                            {/* Right dates + Optional Red x Delete Button */}
                            <div className="flex items-center justify-between lg:justify-end gap-6 shrink-0">
                                <div className="grid grid-cols-3 gap-4 sm:gap-7 text-sm">
                                    <div>
                                        <div className="text-[11px] uppercase tracking-wider text-gray-500">
                                            Data Date
                                        </div>
                                        <div className="text-gray-200 font-medium mt-0.5">
                                            {formatDate(project.last_recalc_date)}
                                        </div>
                                        </div>

                                    <div>
                                        <div className="text-[11px] uppercase tracking-wider text-gray-500">
                                            Plan Start
                                        </div>
                                        <div className="text-gray-200 mt-0.5">
                                            {formatDate(project.plan_start_date)}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-[11px] uppercase tracking-wider text-gray-500">
                                            Plan Finish
                                        </div>
                                        <div className="text-gray-200 mt-0.5">
                                            {formatDate(project.plan_end_date)}
                                        </div>
                                    </div>
                                </div>
                            

                            {hasDeleteAccess && (
                                <button
                                    type="button"
                                    onClick={() => handleDeleteProject(project)}
                                    disabled={deletingId === project.proj_id}
                                    title="Delete project"
                                    aria-label={`Delete project ${project.project_id || project.proj_name}`}
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-red-400
                                        hover:text-red-300 hover:bg-red-500/15 border border-transparent hover:border-red-500/30 
                                        disabled:opacity-40 transition-colors cursor-pointer"
                                >
                                    {deletingId === project.proj_id ? "..." : "✕"}
                                </button>
                            )}
                            </div>
                        </div>
                    </article>
                ))}
            </div>

        </div>
    )

 


}