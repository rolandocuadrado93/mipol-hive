"use client";
import { useRouter } from "next/navigation";
import { AddressFields, PickupPointOptions, useDelivery } from "@/components/delivery-picker";
import { BackLink } from "@/components/nav";
import { useAction } from "@/components/use-action";
import { saveDelivery } from "@/data/actions";
import { useI18n } from "@/i18n/provider";
import { canDeliver } from "@/rules/account";

export function AddressesScreen() {
  const { t } = useI18n();
  const router = useRouter();
  const [delivery, setDelivery] = useDelivery();
  const { isBusy, run, message } = useAction();
  return (
    <main className="screen narrow">
      <BackLink href="/profile">{t.profile.account}</BackLink>
      <h1 className="title-m">{t.addresses.title}</h1>
      <PickupPointOptions title={t.addresses.point} delivery={delivery} onChange={setDelivery} />
      <AddressFields title={t.addresses.home} delivery={delivery} onChange={setDelivery} />
      <p className="note">{t.addresses.note}</p>
      {message}
      <div className="actions">
        <button type="button" className="button button-primary button-large" disabled={isBusy || !canDeliver(delivery)}
          onClick={() => run(() => saveDelivery(delivery), () => router.push("/profile"))}>{t.save}</button>
      </div>
    </main>
  );
}
