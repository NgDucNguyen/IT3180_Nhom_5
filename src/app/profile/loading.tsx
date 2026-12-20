import { Container } from "@/components/layout";
import { PageLoader } from "@/components/ui";

export default function Loading() {
  return <main className="py-8"><Container><PageLoader label="Đang tải hồ sơ..." cardCount={2} /></Container></main>;
}
