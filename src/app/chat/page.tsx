import { redirect } from "next/navigation";
import { Container } from "@/components/layout";
import { AuthError } from "@/features/auth/errors";
import { ChatWorkspace } from "@/features/chat/components/ChatWorkspace";
import { listUserConversations } from "@/features/chat/service";
import { getCurrentUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export const dynamic = "force-dynamic";

interface ChatPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ChatPage({ searchParams }: ChatPageProps) {
  let user;
  try {
    user = await getCurrentUser();
  } catch (error) {
    if (error instanceof AuthError) redirect("/login");
    throw error;
  }

  if (!user) redirect("/login");
  if (user.role === ROLES.ADMIN) redirect("/admin");

  const resolvedParams = await searchParams;
  const selectedId =
    typeof resolvedParams.id === "string" ? resolvedParams.id : undefined;
  const attachListingId =
    typeof resolvedParams.attach === "string" ? resolvedParams.attach : undefined;

  const inbox = await listUserConversations(user.id, selectedId);

  return (
    <main className="py-6 sm:py-8">
      <Container>
        <div className="mb-5">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222]">
            Trò chuyện
          </h1>
        </div>

        <ChatWorkspace
          currentUserId={user.id}
          initialConversations={inbox.items}
          initialSelectedId={selectedId}
          initialAttachListingId={attachListingId}
        />
      </Container>
    </main>
  );
}
