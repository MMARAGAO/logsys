import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: NextRequest) {
  try {
    const { uuid } = await request.json();

    if (!uuid) {
      return NextResponse.json(
        { error: "UUID é obrigatório" },
        { status: 400 }
      );
    }

    // 1. Deletar do Auth (usando admin)
    const { error: authError } =
      await supabaseAdmin.auth.admin.deleteUser(uuid); // 👈
    if (authError) {
      return NextResponse.json(
        { error: "Erro ao deletar do Auth: " + authError.message },
        { status: 500 }
      );
    }

    // 2. Deletar do banco
    const { error: dbError } = await supabase
      .from("usuarios")
      .delete()
      .eq("uuid", uuid);

    if (dbError) {
      return NextResponse.json(
        { error: "Erro ao deletar do banco: " + dbError.message },
        { status: 500 }
      );
    }

    // 3. Deletar do Storage
    const { data: files, error: listError } = await supabase.storage
      .from("avatars")
      .list(uuid);

    if (listError) {
      return NextResponse.json(
        { error: "Erro ao listar arquivos: " + listError.message },
        { status: 500 }
      );
    }

    if (files && files.length > 0) {
      const paths = files.map((file) => `${uuid}/${file.name}`);
      const { error: deleteError } = await supabase.storage
        .from("avatars")
        .remove(paths);

      if (deleteError) {
        return NextResponse.json(
          { error: "Erro ao deletar arquivos: " + deleteError.message },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ message: "Usuário deletado com sucesso!" });
  } catch (error) {
    return NextResponse.json(
      { error: "Erro interno: " + (error as Error).message },
      { status: 500 }
    );
  }
}
