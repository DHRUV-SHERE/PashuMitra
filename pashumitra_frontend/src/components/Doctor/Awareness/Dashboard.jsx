"use client"

import { useEffect, useState } from "react"
import axios from "axios"
import { Target, FileText, Upload } from "lucide-react"
import { API_BASE_URL } from "../../../config/api";
import { Panel, StatCard, StatusBadge } from "../../Dashboard"

export default function DashboardTab() {
  const [doctorId, setDoctorId] = useState(null)
  const [stats, setStats] = useState({ campaigns: 0, posts: 0, documents: 0 })
  const [activities, setActivities] = useState([])

  useEffect(() => {
    // ✅ Get doctor id from localStorage
    try {
      const storedUser = localStorage.getItem("user")
      if (storedUser) {
        const parsed = JSON.parse(storedUser)
        setDoctorId(parsed._id) // doctor id
      } else {
        const storedUserId = localStorage.getItem("userId")
        if (storedUserId) setDoctorId(storedUserId)
      }
    } catch (err) {
      console.error("❌ Error parsing localStorage user:", err)
    }
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      if (!doctorId) return
      try {
        console.log("📌 Fetching dashboard for doctorId:", doctorId)

        const [campaignRes, postRes, docRes, recentCampaigns, recentPosts, recentDocs] =
          await Promise.all([
            axios.get(`${API_BASE_URL}/api/dashboard/campaigns/count/${doctorId}`),
            axios.get(`${API_BASE_URL}/api/dashboard/posts/count/${doctorId}`),
            axios.get(`${API_BASE_URL}/api/dashboard/docs/count/${doctorId}`),
            axios.get(`${API_BASE_URL}/api/dashboard/campaigns/recent/${doctorId}`),
            axios.get(`${API_BASE_URL}/api/dashboard/posts/recent/${doctorId}`),
            axios.get(`${API_BASE_URL}/api/dashboard/docs/recent/${doctorId}`)
          ])

        setStats({
          campaigns: campaignRes.data.total,
          posts: postRes.data.total,
          documents: docRes.data.total
        })

        // merge & sort recent activity
        const merged = [
          ...recentCampaigns.data.map(c => ({
            type: "Campaign",
            title: c.title || "Untitled Campaign",
            action: "Created campaign",
            createdAt: c.createdAt
          })),
          ...recentPosts.data.map(p => ({
            type: "Post",
            title: p.title,
            action: "Published post",
            createdAt: p.createdAt
          })),
          ...recentDocs.data.map(d => ({
            type: "Document",
            title: d.title,
            action: "Uploaded document",
            createdAt: d.createdAt
          }))
        ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

        setActivities(merged)
      } catch (err) {
        console.error("❌ Error fetching dashboard data:", err)
      }
    }

    fetchData()
  }, [doctorId])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={Target} label="Total campaigns" value={stats.campaigns} tone="blue" />
        <StatCard icon={FileText} label="Posts created" value={stats.posts} tone="green" />
        <StatCard icon={Upload} label="Documents uploaded" value={stats.documents} tone="amber" />
      </div>

      <Panel title="Recent activity" description="Latest campaigns, posts and documents">
        {activities.length > 0 ? (
          <ul className="divide-y divide-gray-100">
            {activities.map((act, idx) => (
              <li key={idx} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm text-gray-700">
                <span className="flex items-center gap-2 min-w-0">
                  <StatusBadge tone="gray">{act.type}</StatusBadge>
                  <span className="truncate">{act.action} "{act.title}"</span>
                </span>
                <span className="text-xs text-gray-500 shrink-0">
                  {new Date(act.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-500">No recent activity yet.</p>
        )}
      </Panel>
    </div>
  )
}
