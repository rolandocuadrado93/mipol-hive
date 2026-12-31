"use client";
import { useState } from "react";
import { useI18n } from "@/i18n/provider";
import { pickupPointOf } from "@/rules/account";
import { deliveryPrice } from "@/rules/catalog";
import type { DeliveryDetails, Method, RentalType } from "@/rules/types";
import { Option } from "./option";
import { useShop } from "./shop-provider";

/** What is being chosen. It stays in the page until a button saves it. */
type Choice = { delivery: DeliveryDetails; onChange: (delivery: DeliveryDetails) => void };

/** Starts with the saved details, or with the first pickup point. */
export function useDelivery() {
  const { shop, account } = useShop();
  return useState<DeliveryDetails>(() => ({ ...account.delivery, pickupPointId: pickupPointOf(account.delivery, shop)?.id ?? null }));
}

export function PickupPointOptions({ title, delivery, onChange }: { title: string } & Choice) {
  const { pick } = useI18n();
  const { shop } = useShop();
  return (
    <fieldset className="group">
      <legend className="eyebrow">{title}</legend>
      {shop.pickupPoints.map((point) => (
        <Option key={point.id} group="point" title={pick(point.name)} note={pick(point.openingHours)}
          checked={delivery.pickupPointId === point.id}
          onChoose={() => onChange({ ...delivery, pickupPointId: point.id })} />
      ))}
    </fieldset>
  );
}

export function AddressFields({ title, delivery, onChange }: { title: string } & Choice) {
  const { t } = useI18n();
  const input = (key: "street" | "postalCode" | "city", label: string, placeholder: string, autoComplete: string, maxLength: number) => (
    <label className="labeled">
      <span>{label}</span>
      <input className="field" type="text" placeholder={placeholder} autoComplete={autoComplete} maxLength={maxLength} value={delivery[key]}
        onChange={(event) => onChange({ ...delivery, [key]: event.target.value })} />
    </label>
  );
  return (
    <fieldset className="group">
      <legend className="eyebrow">{title}</legend>
      {input("street", t.delivery.street, "Calle Mayor, 1, 2A", "street-address", 120)}
      <div className="address-line">
        {input("postalCode", t.delivery.postalCode, "28001", "postal-code", 12)}
        {input("city", t.delivery.city, "Madrid", "address-level2", 80)}
      </div>
    </fieldset>
  );
}

/** How the games arrive. The first time it also asks where; later it shows the saved place. */
export function DeliveryPicker({ type, delivery, onChange }: { type: RentalType } & Choice) {
  const { t, pick, format } = useI18n();
  const { shop, account } = useShop();
  const [isEditing, setIsEditing] = useState(false);
  const { method } = delivery;
  const asksWhere = isEditing || !account.hasDeliveryDetails;
  const point = pickupPointOf(delivery, shop);
  const address = [delivery.street, delivery.city].filter(Boolean).join(", ");
  const homePrice = deliveryPrice(type, "home");

  function choose(next: Method) {
    onChange({ ...delivery, method: next });
    if (next === "home" && !delivery.street.trim()) setIsEditing(true);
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
      {asksWhere && method === "pickup_point" && <PickupPointOptions title={t.delivery.whichPoint} delivery={delivery} onChange={onChange} />}
      {asksWhere && method === "home" && <AddressFields title={t.delivery.yourAddress} delivery={delivery} onChange={onChange} />}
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
