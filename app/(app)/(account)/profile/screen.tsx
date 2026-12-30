"use client";
import Link from "next/link";
import { AddressFields, PickupPointOptions } from "@/components/delivery-picker";
import { BackLink } from "@/components/nav";
import { updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";

export function AddressesScreen() {
  const { t } = useI18n();
  return (
    <main className="screen narrow">
      <BackLink href="/profile">{t.profile.account}</BackLink>
      <h1 className="title-m">{t.addresses.title}</h1>
      <PickupPointOptions title={t.addresses.point} />
      <AddressFields title={t.addresses.home} />
      <p className="note">{t.addresses.note}</p>
      <div className="actions">
        <Link className="button button-primary button-large" href="/profile" onClick={() => updateAccount((current) => ({ ...current, hasDeliveryDetails: true }))}>{t.save}</Link>
      </div>
    </main>
  );
}
