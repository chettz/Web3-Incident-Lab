import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

interface Props {
  params: Promise<{ id: string }>;
}

export async function PATCH(req: NextRequest, { params }: Props) {
  try {
    const { id } = await params;
    const body = (await req.json()) as Record<string, unknown>;

    const bodyKeys = Object.keys(body).filter((k) => body[k] !== undefined);
    if (
      bodyKeys.length === 1 &&
      bodyKeys[0] === "hidden" &&
      typeof body.hidden === "boolean"
    ) {
      const supabase = createServiceClient();
      const { data, error } = await supabase
        .from("incidents")
        .update({ hidden: body.hidden })
        .eq("id", id)
        .select()
        .single();

      if (error) {
        console.error("[Supabase] Hidden toggle failed:", error);
        return NextResponse.json(
          { error: `업데이트 실패: ${error.message}` },
          { status: 500 }
        );
      }
      if (!data) {
        return NextResponse.json(
          { error: "해당 인시던트를 찾을 수 없습니다." },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, hidden: data.hidden });
    }

    const { title, lost_amount, attack_vector, attack_description, summary_kr } = body as {
      title?: string;
      lost_amount?: string;
      attack_vector?: string;
      attack_description?: string | null;
      summary_kr?: string;
    };

    if (!title?.trim() || !summary_kr?.trim()) {
      return NextResponse.json(
        { error: "제목과 본문은 필수입니다." },
        { status: 400 }
      );
    }

    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("incidents")
      .update({ title, lost_amount, attack_vector, attack_description, summary_kr })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[Supabase] Update failed:", error);
      return NextResponse.json(
        { error: `업데이트 실패: ${error.message}` },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "해당 인시던트를 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    // 사용자가 입력한 attack_vector가 DB에 없으면 categories 테이블에 자동 추가
    if (attack_vector?.trim() && attack_vector !== "미확인") {
      await supabase
        .from("attack_vector_categories")
        .upsert({ name: attack_vector.trim() }, { onConflict: "name", ignoreDuplicates: true });
    }

    return NextResponse.json({ id: data.id, title: data.title });
  } catch (err) {
    console.error("[incidents/PATCH] Unexpected error:", err);
    return NextResponse.json(
      { error: "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: Props) {
  try {
    const { id } = await params;

    const supabase = createServiceClient();
    const { error } = await supabase
      .from("incidents")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[Supabase] Delete failed:", error);
      return NextResponse.json(
        { error: `삭제 실패: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[incidents/DELETE] Unexpected error:", err);
    return NextResponse.json(
      { error: "서버 내부 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
