import { Container } from "@/components/layout";
import { EmptyState } from "@/components/ui";
import { AlertTriangleIcon } from "@/components/ui/Icons";

export default function ListingNotFoundPage() {
  return (
    <main className="py-14">
      <Container>
        <EmptyState
          icon={<AlertTriangleIcon className="h-7 w-7" />}
          title="Không tìm thấy tin đăng hoặc thiết bị đã bị ẩn"
          description="Tin đăng bạn đang tìm không tồn tại, đang chờ kiểm duyệt hoặc đã được người bán gỡ khỏi danh sách công khai."
          actionLabel="Quay lại Khám phá sản phẩm"
          actionHref="/listings"
        />
      </Container>
    </main>
  );
}
