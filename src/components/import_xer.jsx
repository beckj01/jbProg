import {useState} from 'react'

export default function XerImportButton({token, onImportSuccess}) {
    const [uploading, setUploading] = useState(false)
    const [statusMsg, setStatusMsg] = useState(null)

    const handleFileChange = async (e) => {
        const selectedFile = e.target.files?.[0]
        if (!selectedFile) return

        setUploading(true)
        setStatusMsg(null)

        try {
            const formData = new FormData()
            formData.append("file", selectedFile)

            const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/schedule/import-xer`, {
                method: "POST", 
                headers: {Authorization: `Bearer ${token}`},
                body: formData
            })

            const rawBody = await res.text()
            let data = null
            
            if (rawBody) {
                try {
                    data = JSON.parse(rawBody)
                } catch {
                    // Non-JSON resopnse body (e.g. plain text of HTML error page)
                }
            }

            //const data = await res.json()
            if (!res.ok) {
                const detail = 
                    (data && (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail))) ||
                    rawBody || `HTTP ${res.status} ${res.statusText}`
                throw new Error(detail)
            }

            setStatusMsg(`Imported ${data.projects_imported} project(s), ${data.tasks_imported} tasks, and ${data.relationships_imported} task links.`)
            if (onImportSuccess) onImportSuccess(data)
        } catch (err) {
            setStatusMsg(`Error: ${err.message}`)
        } finally {
            setUploading(false)
            e.target.value = ""
        }
    }



    return (
        <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-2 p-2 bg-indigo-600 hover:bg-indigo-500
            text-white text-sm font-medium rounded-xl cursor-pointer transition-colors">
                <span>{uploading ? "Importing .xer..." : "Import .xer schedule file"}</span>
                <input
                    type="file"
                    accept=".xer"
                    onChange={handleFileChange}
                    disabled={uploading}
                    className="hidden"
                    />
            </label>
            {statusMsg && <p className="text-xs text-gray-300">{statusMsg}</p>}
        </div>
    )
}