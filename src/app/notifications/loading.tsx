import { Container } from "@/components/layout";
import { PageLoader } from "@/components/ui";

export default function Loading() {
  return <main className="py-8"><Container><PageLoader label="Đang tải thông báo..." cardCount={5} /></Container></main>;
}
