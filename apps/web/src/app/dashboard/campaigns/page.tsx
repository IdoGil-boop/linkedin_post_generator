"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectItem } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plus } from "lucide-react";

export default function CampaignsPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<any[]>([]);

  const handleCreateCampaign = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name"),
      objective: formData.get("objective"),
      budget: formData.get("budget"),
      targeting: {
        location: formData.get("location"),
        jobTitle: formData.get("jobTitle"),
        industry: formData.get("industry"),
      },
    };

    // TODO: Call API endpoint
    console.log("Creating campaign:", data);

    setTimeout(() => {
      setIsLoading(false);
      alert("Campaign created successfully!");
    }, 1500);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Campaign Builder</h1>
        <p className="mt-2 text-gray-600">
          Create and manage your LinkedIn advertising campaigns
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Create Campaign Form */}
        <Card>
          <CardHeader>
            <CardTitle>Create New Campaign</CardTitle>
            <CardDescription>
              Set up your campaign with targeting and budget options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCampaign} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Campaign Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="Q1 2024 Product Launch"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="objective">Campaign Objective</Label>
                <Select
                  id="objective"
                  name="objective"
                  placeholder="Select objective"
                  required
                >
                  <SelectItem value="brand_awareness">Brand Awareness</SelectItem>
                  <SelectItem value="website_visits">Website Visits</SelectItem>
                  <SelectItem value="engagement">Engagement</SelectItem>
                  <SelectItem value="lead_generation">Lead Generation</SelectItem>
                  <SelectItem value="website_conversions">Website Conversions</SelectItem>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="budget">Daily Budget (USD)</Label>
                <Input
                  id="budget"
                  name="budget"
                  type="number"
                  placeholder="100"
                  min="10"
                  required
                />
              </div>

              <div className="space-y-4 rounded-lg border p-4">
                <h3 className="font-semibold text-sm">Targeting Options</h3>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    name="location"
                    placeholder="United States, United Kingdom"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="jobTitle">Job Titles</Label>
                  <Input
                    id="jobTitle"
                    name="jobTitle"
                    placeholder="Marketing Manager, CMO"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    name="industry"
                    placeholder="Technology, Marketing"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Campaign...
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Campaign
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Campaigns List */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Your Campaigns</CardTitle>
              <CardDescription>
                {campaigns.length === 0
                  ? "No campaigns yet. Create your first campaign to get started."
                  : `${campaigns.length} active campaigns`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {campaigns.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="rounded-full bg-gray-100 p-4">
                    <Plus className="h-8 w-8 text-gray-400" />
                  </div>
                  <p className="mt-4 text-sm text-gray-600">
                    Create your first campaign to start advertising on LinkedIn
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {campaigns.map((campaign, index) => (
                    <div
                      key={index}
                      className="rounded-lg border p-4 hover:bg-gray-50"
                    >
                      <h4 className="font-semibold">{campaign.name}</h4>
                      <p className="text-sm text-gray-600">{campaign.objective}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-blue-200 bg-blue-50">
            <CardHeader>
              <CardTitle className="text-blue-900">Pro Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-blue-800">
              <p>• Start with a daily budget of at least $25 for optimal reach</p>
              <p>• Narrow your targeting to reach the most relevant audience</p>
              <p>• Use A/B testing to compare different ad creatives</p>
              <p>• Monitor performance regularly and adjust bids accordingly</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
