"use client";
import { useState } from "react";
import { updateAccount } from "@/data/demo-account";
import { useI18n } from "@/i18n/provider";
import { pickupPointOf } from "@/rules/account";
import { deliveryPrice } from "@/rules/catalog";
import type { Account, Method, RentalType } from "@/rules/types";
import { Option } from "./option";
import { useShop } from "./shop-provider";

export const hasAddress = (account: Account) => account.address.street.trim() !== "";
export const canDeliver = (account: Account) => account.deliveryMethod === "pickup_point" || hasAddress(account);

export function PickupPointOptions({ title }: { title: string }) {
  const { pick } = useI18n();
  const { shop, account } = useShop();
  return (
    <fieldset className="group">
      <legend className="eyebrow">{title}</legend>
      {shop.pickupPoints.map((point) => (
        <Option key={point.id} group="point" title={pick(point.name)} note={pick(point.openingHours)}
          checked={pickupPointOf(account, shop) === point}
          onChoose={() => updateAccount((current) => ({ ...current, pickupPointId: point.id }))} />
      ))}
    </fieldset>
  );
}

export function AddressFields({ title }: { title: string }) {
  const { t } = useI18n();
  const { account } = useShop();
  const input = (key: keyof Account["address"], label: string, placeholder: string, autoComplete: string) => (
    <label className="labeled">
      <span>{label}</span>
      <input className="field" type="text" placeholder={placeholder} autoComplete={autoComplete} value={account.address[key]}
        onChange={(event) => {
          const value = event.target.value;
          updateAccount((current) => ({ ...current, address: { ...current.address, [key]: value } }));
        }} />
    </label>
  );
  return (
    <fieldset className="group">
      <legend className="eyebrow">{title}</legend>
      {input("street", t.delivery.street, "Calle Mayor, 1, 2A", "street-address")}
      <div className="address-line">
        {input("postalCode", t.delivery.postalCode, "28001", "postal-code")}
        {input("city", t.delivery.city, "Madrid", "address-level2")}
      </div>
    </fieldset>
  );
}

/** How the games arrive. The first time it also asks where; later it shows the saved place. */
export function DeliveryPicker({ type }: { type: RentalType }) {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const [isEditing, setIsEditing] = useState(false);
  const method = account.deliveryMethod;
  const asksWhere = isEditing || !account.hasDeliveryDetails;
  const point = pickupPointOf(account, shop);
  const address = [account.address.street, account.address.city].filter(Boolean).join(", ");
  const homePrice = deliveryPrice(type, "home");

  function choose(next: Method) {
    updateAccount((current) => ({ ...current, deliveryMethod: next }));
    if (next === "home" && !hasAddress(account)) setIsEditing(true);
  }

  return (
    <>
      <fieldset className="group">
        <legend className="eyebrow">{t.delivery.heading}</legend>
        <Option group="method" title={t.delivery.pickupPoint} note={t.delivery.pickupNote} price={t.free}
          checked={method === "pickup_point"} onChoose={() => choose("pickup_point")} />
        <Option group="method" title={t.delivery.home} note={t.delivery.homeNote}
          price={homePrice ? format.money(homePrice) : t.included}
          checked={method === "home"} onChoose={() => choose("home")} />
      </fieldset>
      {asksWhere && method === "pickup_point" && <PickupPointOptions title={t.delivery.whichPoint} />}
      {asksWhere && method === "home" && <AddressFields title={t.delivery.yourAddress} />}
      {!asksWhere && (
        <div className="row-between">
          <p className="note">
            {method === "home" ? (address ? t.delivery.to(address) : t.delivery.addressMissing) : point && t.delivery.at(pick(point.name))}
          </p>
          <button type="button" className="link note" onClick={() => setIsEditing(true)}>{t.change}</button>
        </div>
      )}
    </>
  );
}
