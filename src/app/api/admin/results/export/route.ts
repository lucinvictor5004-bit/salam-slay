import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getAdminResults } from "@/lib/store";

function csvCell(value: string | number): string {
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const topParam = Number(searchParams.get("top") ?? "0");
  const limit = Number.isFinite(topParam) && topParam > 0 ? Math.floor(topParam) : 0;

  const results = await getAdminResults();
  const rows: string[] = [
    ["Номинация", "Номинант", "Голоса", "Процент", "Всего в номинации"]
      .map(csvCell)
      .join(","),
  ];

  for (const nom of results.nominations) {
    const list = limit > 0 ? nom.nominees.slice(0, limit) : nom.nominees;
    for (const m of list) {
      rows.push(
        [nom.title, m.name, m.votes, `${m.percent}%`, nom.totalVotes]
          .map(csvCell)
          .join(",")
      );
    }
  }

  const csv = "\uFEFF" + rows.join("\r\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="salam-results.csv"',
    },
  });
}
