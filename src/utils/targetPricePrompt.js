import Swal from "sweetalert2";
import i18n from "../i18n";
import { parseTargetPrice, validateTargetPrice } from "./targetPrice";

/**
 * Shared "Set Target Price" popup (Products page, detail page suggestions, EventDetail page).
 * Returns null when the user clicks Cancel; otherwise { targetPrice } – null when empty (track only, no price alert).
 * @param {object} [classOverrides] SweetAlert customClass entries that replace the defaults (a page's own popup look).
 */
export async function askTargetPrice(classOverrides = {}) {
  const t = i18n.t.bind(i18n);
  const { value, isConfirmed } = await Swal.fire({
    title: t("Set Target Price"),
    text: t("Get alerted when the price drops to this level. Optional – leave blank to just track."),
    input: "text",
    inputAttributes: {
      inputmode: "numeric",
      pattern: "[0-9]*",
    },
    inputPlaceholder: t("e.g. 22000000"),
    icon: "question",
    iconColor: "#2E7DFF",
    showCancelButton: true,
    confirmButtonText: t("Confirm"),
    cancelButtonText: t("Cancel"),
    buttonsStyling: false,
    reverseButtons: true,
    focusCancel: true,
    backdrop: `
      rgba(0, 0, 0, 0.4)
      backdrop-filter
      backdrop-blur-sm
    `,
    customClass: {
      container: "!font-inter",
      popup: "!rounded-2xl !shadow-2xl !border !border-gray-100 !p-8 !bg-white !max-w-lg !w-full",
      title: "!text-3xl !font-semibold !font-inter !text-gray-900 !p-0 !m-0 !mt-2",
      htmlContainer: "!text-lg !font-inter !text-gray-500 !mt-3 !mb-6 !p-0",
      validationMessage: "!text-center",
      text: "!text-base !font-inter !italic !text-gray-500 !mt-3 !mb-6 !p-0",
      input: "!border !border-gray-300 !rounded-xl !px-4 !py-3 !text-lg !text-center !w-[85%] !mx-auto !block !mb-6 focus:!outline-none focus:!ring-2 focus:!ring-orange-500/20 focus:!border-orange-500",
      actions: "!flex !w-full !gap-4 !justify-center !mt-0 !p-0",
      confirmButton: "!bg-[#2E7DFF] !font-inter !cursor-pointer hover:!bg-[#0D2D5B] !text-white !font-bold !rounded-lg !px-8 !py-3 !transition-all !shadow-sm",
      cancelButton: "!bg-white !font-inter !font-bold !cursor-pointer hover:!bg-gray-50 !text-gray-700 !rounded-lg !px-8 !py-3 !border !border-gray-200 !transition-all !shadow-sm",
      ...classOverrides,
    },
    inputValidator: validateTargetPrice,
  });

  return isConfirmed ? { targetPrice: parseTargetPrice(value) } : null;
}
