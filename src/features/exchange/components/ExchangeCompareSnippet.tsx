import { PriceText, StatusBadge } from "@/components/ui";
import type { ExchangeOfferDTO } from "../service";
import { exchangeSpecLabel, parseExchangeSpecs } from "../comparison";

export function ExchangeCompareSnippet({ offer }: { offer: ExchangeOfferDTO }) {
  const offered = parseExchangeSpecs(offer.offeredListing.specsJson);
  const target = parseExchangeSpecs(offer.targetListing.specsJson);
  const keys = [...new Set([...Object.keys(offered), ...Object.keys(target)])].slice(0, 6);
  const priceDifference = offer.targetListing.price - offer.offeredListing.price;
  const differenceWithCash = offer.offeredListing.price + offer.cashTopUp - offer.targetListing.price;
  const money = (amount: number) => Math.abs(amount).toLocaleString("vi-VN") + " ₫";

  return (
    <section aria-label="So sánh nhanh hai thiết bị" className="mt-4 overflow-hidden rounded-xl border border-border-subtle bg-surface text-foreground">
      <h3 className="border-b border-border-subtle bg-muted px-3 py-2 text-sm font-bold">So sánh nhanh hai thiết bị</h3>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-left text-xs">
          <thead><tr className="border-b border-border-subtle">
            <th scope="col" className="w-1/4 p-3">Tiêu chí</th>
            <th scope="col" className="p-3">Máy đem đổi</th>
            <th scope="col" className="p-3">Máy mục tiêu</th>
          </tr></thead>
          <tbody>
            <tr className="border-b border-border-subtle">
              <th scope="row" className="p-3">Giá niêm yết</th>
              <td className="break-words p-3"><PriceText amount={offer.offeredListing.price} size="sm" /></td>
              <td className="break-words p-3"><PriceText amount={offer.targetListing.price} size="sm" /></td>
            </tr>
            <tr className="border-b border-border-subtle">
              <th scope="row" className="p-3">Tình trạng</th>
              <td className="p-3"><StatusBadge status={offer.offeredListing.condition} entity="condition" /></td>
              <td className="p-3"><StatusBadge status={offer.targetListing.condition} entity="condition" /></td>
            </tr>
            {keys.map((key) => <tr key={key} className="border-b border-border-subtle last:border-0">
              <th scope="row" className="break-words p-3">{exchangeSpecLabel(key)}</th>
              <td className="break-words p-3">{Object.hasOwn(offered, key) ? offered[key] : "Chưa cung cấp"}</td>
              <td className="break-words p-3">{Object.hasOwn(target, key) ? target[key] : "Chưa cung cấp"}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <div className="space-y-1 border-t border-border-subtle bg-muted px-3 py-3 text-xs text-muted-foreground">
        <p>{priceDifference === 0 ? "Hai máy có cùng giá niêm yết."
          : `Máy mục tiêu có giá ${priceDifference > 0 ? "cao" : "thấp"} hơn máy đem đổi ${money(priceDifference)}.`}</p>
        <p>Tiền bù người gửi đề nghị: <strong className="text-foreground">{money(offer.cashTopUp)}</strong>.</p>
        <p>{differenceWithCash === 0 ? "Giá máy đem đổi cộng tiền bù bằng giá niêm yết máy mục tiêu."
          : `Giá máy đem đổi cộng tiền bù ${differenceWithCash > 0 ? "cao" : "thấp"} hơn giá máy mục tiêu ${money(differenceWithCash)}.`}</p>
        <p>Giá niêm yết chỉ để tham khảo; tiền bù do hai bên thỏa thuận.</p>
      </div>
    </section>
  );
}
