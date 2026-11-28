"use client"

import { useState } from "react"
import { BarChart3, Plus, Upload, Target, FolderOpen } from "lucide-react"
import { PageHeader } from "../../components/Dashboard"

import DashboardTab from "../../components/Doctor/Awareness/Dashboard"
import CreatePostTab from "../../components/Doctor/Awareness/CreatePost"
import UploadDocsTab from "../../components/Doctor/Awareness/UploadDocs"
import MyContentTab from "../../components/Doctor/Awareness/MyContent"
import CampaignsTab from "../../components/Doctor/Awareness/Campaign"

export default function AwarenessPage() {
  const [activeTab, setActiveTab] = useState("dashboard")

  const tabs = [
    { id: "dashboard", label: "Overview", icon: BarChart3, component: <DashboardTab /> },
    { id: "my-content", label: "My content", icon: FolderOpen, component: <MyContentTab /> },
    { id: "create-post", label: "Create post", icon: Plus, component: <CreatePostTab /> },
    { id: "upload-docs", label: "Upload docs", icon: Upload, component: <UploadDocsTab /> },
    { id: "campaigns", label: "Campaigns", icon: Target, component: <CampaignsTab /> },
  ]

  return (
    <>
      <PageHeader
        title="Awareness"
        description="Manage livestock awareness posts, documents, blogs and campaigns."
      />

      <div
        role="tablist"
        aria-label="Awareness sections"
        className="mb-4 inline-flex max-w-full overflow-x-auto gap-1 rounded-lg bg-gray-100 p-1"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap min-h-[36px] px-3 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              activeTab === tab.id
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <tab.icon className="w-4 h-4" aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div key={activeTab}>{tabs.find((t) => t.id === activeTab)?.component}</div>
    </>
  )
}
