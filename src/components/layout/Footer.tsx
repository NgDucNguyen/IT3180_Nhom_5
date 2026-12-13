import { Container } from "./Container";
import { EladeWordmark } from "./EladeLogo";

/**
 * Footer tối giản dùng chung toàn ứng dụng.
 */
export function Footer() {
  return (
    <footer className="mt-auto bg-transparent text-[#57493f]">
      <Container className="py-5">
        <p className="inline-flex items-center gap-1.5 text-xs text-[#8c7a6b]">
          <span>© {new Date().getFullYear()}</span>
          <EladeWordmark size="xs" tone="light" />
        </p>
      </Container>
    </footer>
  );
}
