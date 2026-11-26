-- Permite al usuario fijar la fecha del próximo cobro.
-- Las suscripciones existentes siguen calculándola desde su último pago.

ALTER TABLE "Subscription"
    ADD COLUMN "nextChargeDate" TIMESTAMP(3);
