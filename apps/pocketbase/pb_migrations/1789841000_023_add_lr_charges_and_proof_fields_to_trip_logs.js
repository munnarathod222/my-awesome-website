/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  try {
    const collection = app.findCollectionByNameOrId("trip_logs");
    if (!collection) return;

    let changed = false;

    const ensureField = (name, factory) => {
      let existing = null;
      try { existing = collection.fields.getByName(name); } catch (_) {}
      if (!existing) {
        collection.fields.add(factory());
        changed = true;
      }
    };

    ensureField("lr_charges", () => new NumberField({
      name: "lr_charges",
      required: false,
      min: 0,
      system: false,
      presentable: false
    }));

    ensureField("lr_paid_by", () => new TextField({
      name: "lr_paid_by",
      required: false,
      system: false,
      presentable: false
    }));

    ensureField("broker_paid_by", () => new TextField({
      name: "broker_paid_by",
      required: false,
      system: false,
      presentable: false
    }));

    const proofMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "application/pdf"
    ];

    for (const proofName of [
      "loading_payment_proof",
      "unloading_payment_proof",
      "broker_payment_proof",
      "lr_payment_proof"
    ]) {
      ensureField(proofName, () => new FileField({
        name: proofName,
        required: false,
        system: false,
        presentable: false,
        maxSelect: 1,
        maxSize: 15728640,
        mimeTypes: proofMimeTypes,
        protected: false,
        thumbs: []
      }));
    }

    if (changed) {
      return app.save(collection);
    }
  } catch (err) {
    console.error("Migration error in 1789841000_023_add_lr_charges_and_proof_fields_to_trip_logs:", err);
  }
}, (app) => {
  try {
    const collection = app.findCollectionByNameOrId("trip_logs");
    if (collection) {
      for (const name of [
        "lr_charges",
        "lr_paid_by",
        "broker_paid_by",
        "loading_payment_proof",
        "unloading_payment_proof",
        "broker_payment_proof",
        "lr_payment_proof"
      ]) {
        try { collection.fields.removeByName(name); } catch (_) {}
      }
      return app.save(collection);
    }
  } catch (_) {}
});
