import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AnalyticsCharts from "./AnalyticsCharts";

const STAGE_META: Record<string, { label: string; color: string }> = {
  LEAD: { label: "Lead", color: "#60a5fa" },
  QUALIFIED: { label: "Qualified", color: "#a78bfa" },
  PROPOSAL: { label: "Proposal", color: "#fbbf24" },
  WON: { label: "Won", color: "#34d399" },
  LOST: { label: "Lost", color: "#f87171" },
};

export default async function AnalyticsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = session.user.id as string;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { organizationId: true, organization: { select: { name: true } } },
  });

  if (!user?.organizationId) {
    redirect("/login");
  }

  const orgId = user.organizationId;

  const stageAggregates = await prisma.deal.groupBy({
    by: ["stage"],
    where: { organizationId: orgId },
    _sum: { value: true },
    _count: { _all: true },
  });

  const stageData = Object.keys(STAGE_META).map((stage) => {
    const found = stageAggregates.find((s) => s.stage === stage);
    return {
      stage,
      label: STAGE_META[stage].label,
      color: STAGE_META[stage].color,
      value: found?._sum.value ? Number(found._sum.value) : 0,
      count: found?._count._all ?? 0,
    };
  });

  const wonValue = stageData.find((s) => s.stage === "WON")?.value ?? 0;
  const openValue = stageData
    .filter((s) => ["LEAD", "QUALIFIED", "PROPOSAL"].includes(s.stage))
    .reduce((sum, s) => sum + s.value, 0);
  const totalDeals = stageData.reduce((sum, s) => sum + s.count, 0);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const recentDeals = await prisma.deal.findMany({
    where: { organizationId: orgId, createdAt: { gte: sixMonthsAgo } },
    select: { value: true, createdAt: true, stage: true },
  });

  const monthLabels: string[] = [];
  const monthBuckets: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
    monthLabels.push(key);
    monthBuckets[key] = 0;
  }

  for (const deal of recentDeals) {
    if (deal.stage !== "WON") continue;
    const key = deal.createdAt.toLocaleString("en-US", {
      month: "short",
      year: "2-digit",
    });
    if (key in monthBuckets) {
      monthBuckets[key] += Number(deal.value);
    }
  }

  const revenueByMonth = monthLabels.map((label) => ({
    month: label,
    revenue: monthBuckets[label],
  }));

  return (
    <div className="min-h-screen bg-[#0a0a0a] px-6 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <span className="live-dot" />
              <span className="font-mono text-xs uppercase tracking-widest text-[#8b8b8b]">
                RealView CRM
              </span>
            </div>
            <h1 className="text-2xl font-semibold text-white">Analytics</h1>
            <p className="text-sm text-[#8b8b8b]">
              {user.organization?.name} · {totalDeals} deals tracked
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-md border border-[#262626] bg-[#161616] px-3 py-1.5 text-sm font-medium text-[#ededed] transition-colors hover:bg-[#1c1c1c]"
          >
            ← Dashboard
          </Link>
        </div>

        <AnalyticsCharts
          wonValue={wonValue}
          openValue={openValue}
          totalDeals={totalDeals}
          stageData={stageData}
          revenueByMonth={revenueByMonth}
        />
      </div>
    </div>
  );
}