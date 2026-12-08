 import {useEffect, useRef, useState} from 'react'
 
 export default function NavBar({currentView, setCurrentView, onLogout}) {
    const [scheduleOpen, setScheduleOpen] = useState(false)
    const dropdownRef = useRef(null)

    const isScheduleActive = ["projects", "tasks", "import_xer"].includes(currentView)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setScheduleOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    const handleSelectView = (viewName) => {
        setCurrentView(viewName)
        setScheduleOpen(false)
    }


    return(
        <nav className="bg-gray-900 border-b border_gray-800 p-4 flex justify-between items-center, text-gray-200">
            <h1 onClick={() => setCurrentView("home")} 
                className="font-bold text-lg tracking-wide text-indigo-400 cursor-pointer">
                    JB Progress Database
            </h1>
            <div className="flex items-center space-x-6">
                {/* Schedule Dropdown (hover & click)*/}        
                <div 
                    ref={dropdownRef} 
                    className="relative"
                    onMouseEnter={() => setScheduleOpen(true)}
                    onMouseLeave={() => setScheduleOpen(false)}
                >
                    <button 
                        type="button"
                        onClick={() => setScheduleOpen((prev) => !prev)}
                        className={`inline-flex items-center gap-1 text-sm font-medium transition-colors hover:text-indigo-400 cursor-pointer ${
                            isScheduleActive ? "text-indigo-400" : "text-gray-400"
                        }`}
                    >
                        <span>Schedule</span>
                        <span className="text-xs">▾</span>
                    </button>

                    {scheduleOpen && (
                        <div className="absolute left-0 top-full pt-1 w-44 z-50">
                            <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-xl py-1 flex flex-col">
                                <button
                                    type="button"
                                    onClick={() => handleSelectView("projects")}
                                    className={`text-left px-4 py-2 text-sm transition-colors hover:bg-gray-700 hover:text-indigo-300 cursor-pointer ${
                                        currentView === "projects" ? "text-indigo-400 font-medium" : "text-gray-200"
                                    }`}>
                                        Projects
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSelectView("tasks")}
                                    className={`text-left px-4 py-2 text-sm transition-colors hover:bg-gray-700 hover:text-indigo-300 cursor-pointer ${
                                        currentView === "tasks" ? "text-indigo-400 font-medium" : "text-gray-200"
                                    }`}>
                                        Tasks
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSelectView("import_xer")}
                                    className={`text-left px-4 py-2 text-sm transition-colors hover:bg-gray-700 hover:text-indigo-300 cursor-pointer ${
                                        currentView === "import_xer" ? "text-indigo-400 font-medium" : "text-gray-200"
                                    }`}>
                                        Import XER
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <button onClick={() => setCurrentView("posts")} 
                    className={`text-sm font-medium transition-colors hover:text-indigo-400 cursor-pointer ${currentView === "posts" ? "text-indigo-400" : "text-gray-400"}`}>
                    Posts
                </button>
                <button onClick={() => setCurrentView("quantities")} 
                    className={`text-sm font-medium transition-colors hover:text-indigo-400 cursor-pointer ${currentView === "quantities" ? "text-indigo-400" : "text-gray-400"}`}>
                    Quantities
                </button>
                <button onClick={() => setCurrentView("user")} 
                    className={`text-sm font-medium transition-colors hover:text-indigo-400 cursor-pointer ${currentView === "user" ? "text-indigo-400" : "text-gray-400"}`}>
                    User Profiles
                </button>
                <button onClick={onLogout} 
                    className="bg-red-600/80 hover:bg-red-600 text-white text-sm font-medium px-3 py-1 rounded-lg 
                        transition-colors shadow-lg shadow-red-950/30 cursor-pointer">
                    Logout
                </button>
            </div>
        </nav>
    )
}