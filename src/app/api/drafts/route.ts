import { getTrackerSession } from "@/lib/auth/session";
import { ApiError, handleApiError, jsonOk } from "@/lib/services/api-helpers";
import {
  deleteFormDraftForSession,
  saveFormDraftForSession,
} from "@/lib/services/draft-service";
import { DraftSaveSchema } from "@/lib/validations/aw-schemas";

export async function PUT(req: Request) {
  try {
    const session = await getTrackerSession();
    const body: unknown = await req.json();
    const parsed = DraftSaveSchema.parse(body);
    const draft = await saveFormDraftForSession(
      parsed.key,
      parsed.values,
      parsed.fileNames,
      session
    );
    return jsonOk({ draft });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getTrackerSession();
    const url = new URL(req.url);
    const key = url.searchParams.get("key") ?? "";
    if (!key) throw new ApiError(400, "กรุณาระบุ draft key");
    await deleteFormDraftForSession(key, session);
    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
