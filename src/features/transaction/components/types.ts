export interface PendingRequestAction {
  id: string;
  action: "accept" | "reject";
  title: string;
}

export interface ReviewTarget {
  transactionId: string;
  partnerName: string;
  listingTitle: string;
}
