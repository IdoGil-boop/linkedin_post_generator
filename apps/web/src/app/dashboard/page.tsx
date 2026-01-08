import { auth } from "@/lib/auth";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {session?.user.name?.split(" ")[0] ?? "User"}!
        </h1>
        <p className="mt-2 text-gray-600">
          Manage your LinkedIn marketing campaigns with AI-powered tools
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">Active Campaigns</p>
            <span className="text-2xl">📊</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-gray-900">0</p>
          <p className="mt-1 text-xs text-gray-500">No campaigns yet</p>
        </div>

        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">Generated Images</p>
            <span className="text-2xl">🎨</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-gray-900">0</p>
          <p className="mt-1 text-xs text-gray-500">Create your first image</p>
        </div>

        <div className="rounded-lg border bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-600">Total Impressions</p>
            <span className="text-2xl">📈</span>
          </div>
          <p className="mt-2 text-3xl font-bold text-gray-900">0</p>
          <p className="mt-1 text-xs text-gray-500">Start a campaign to see metrics</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Link
          href="/dashboard/campaigns"
          className="group rounded-lg border bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
        >
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600">
            📊 Campaign Builder
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            Create LinkedIn ad campaigns with targeting validation and bid guidance
          </p>
        </Link>

        <Link
          href="/dashboard/images"
          className="group rounded-lg border bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
        >
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-purple-600">
            🎨 Nano Banana Images
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            Generate professional images with Gemini AI and automatic SynthID watermarking
          </p>
        </Link>

        <Link
          href="/dashboard/analytics"
          className="group rounded-lg border bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
        >
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-green-600">
            📈 Analytics & Guardrails
          </h3>
          <p className="mt-2 text-sm text-gray-600">
            Monitor performance with automatic budget controls and spend alerts
          </p>
        </Link>
      </div>

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-6">
        <h3 className="text-lg font-semibold text-blue-900">
          🚀 Getting Started
        </h3>
        <ol className="mt-4 list-inside list-decimal space-y-2 text-sm text-blue-800">
          <li>Connect your LinkedIn account to enable campaign management</li>
          <li>Create your first campaign with targeting options</li>
          <li>Generate engaging content and images with AI</li>
          <li>Monitor performance with real-time analytics</li>
        </ol>
      </div>
    </div>
  );
}
