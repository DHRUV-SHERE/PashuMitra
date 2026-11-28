"use client";
import React, { useState } from "react";
import { PageHeader } from "../../components/Dashboard";
import AwarenessPosts from "../../components/Farmer/Awareness/AwarenessPost";
import AwarenessBlogs from "../../components/Farmer/Awareness/AwarenessBlogs";
import AwarenessCampaigns from "../../components/Farmer/Awareness/AwarenessCampaign";

export default function Awareness_Farmer() {
  const [activeTab, setActiveTab] = useState("Posts"); // default tab

  const tabs = ["Posts", "Blogs", "Campaigns"];

  return (
    <div>
      <PageHeader
        title="Awareness"
        description="Posts, blogs and health campaigns for farmers."
        actions={
          <div role="tablist" aria-label="Awareness sections" className="inline-flex rounded-lg bg-gray-100 p-1">
            {tabs.map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`min-h-[44px] px-4 rounded-md text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  activeTab === tab
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        }
      />

      {activeTab === "Posts" && <AwarenessPosts />}
      {activeTab === "Blogs" && <AwarenessBlogs />}
      {activeTab === "Campaigns" && <AwarenessCampaigns />}
    </div>
  );
}
