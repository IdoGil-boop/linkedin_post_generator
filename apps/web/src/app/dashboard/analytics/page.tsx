"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Users,
  Eye,
  MousePointerClick,
  AlertTriangle,
} from "lucide-react";

export default function AnalyticsPage() {
  // Mock data - will be replaced with real API data
  const metrics = {
    impressions: 0,
    clicks: 0,
    ctr: 0,
    spend: 0,
    conversions: 0,
    costPerConversion: 0,
  };

  const guardrails = [
    {
      id: 1,
      name: "Daily Budget Alert",
      status: "active",
      threshold: "$100/day",
      current: "$0/day",
    },
    {
      id: 2,
      name: "CTR Monitoring",
      status: "active",
      threshold: "< 0.5%",
      current: "N/A",
    },
    {
      id: 3,
      name: "CPC Alert",
      status: "active",
      threshold: "> $10",
      current: "N/A",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Analytics & Guardrails</h1>
        <p className="mt-2 text-gray-600">
          Monitor campaign performance and manage automatic budget controls
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Impressions</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.impressions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              No data yet - start a campaign
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clicks</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.clicks.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              No data yet
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Click-Through Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.ctr.toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">
              Average CTR across campaigns
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spend</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${metrics.spend.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Total advertising spend
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.conversions}</div>
            <p className="text-xs text-muted-foreground">
              Total conversions tracked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cost Per Conversion</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${metrics.costPerConversion.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Average cost per conversion
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Guardrails */}
      <Card>
        <CardHeader>
          <CardTitle>Active Guardrails</CardTitle>
          <CardDescription>
            Automatic monitoring and alerts to protect your budget
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {guardrails.map((guardrail) => (
              <div
                key={guardrail.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div className="flex items-center space-x-4">
                  <div className="rounded-full bg-green-100 p-2">
                    <AlertTriangle className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">{guardrail.name}</h4>
                    <p className="text-xs text-gray-600">
                      Threshold: {guardrail.threshold}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                    {guardrail.status}
                  </div>
                  <p className="mt-1 text-xs text-gray-600">
                    Current: {guardrail.current}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Campaign Performance (Placeholder) */}
      <Card>
        <CardHeader>
          <CardTitle>Campaign Performance</CardTitle>
          <CardDescription>
            Detailed metrics for each active campaign
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="rounded-full bg-gray-100 p-6">
              <BarChart3 className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-gray-900">
              No campaign data yet
            </h3>
            <p className="mt-2 text-sm text-gray-600 max-w-sm">
              Start running campaigns to see detailed performance metrics and analytics
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
