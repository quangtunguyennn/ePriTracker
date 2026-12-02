import Swal from 'sweetalert2';
import i18n from '../../i18n';

const baseOptions = {
  buttonsStyling: false,
  backdrop: 'rgba(9, 31, 66, 0.55)',
  customClass: {
    container: '!font-inter',
    popup: '!w-[min(100%,30rem)] !rounded-2xl !border !border-slate-200 !bg-white !px-6 !pb-6 !pt-7 !shadow-2xl sm:!px-8 sm:!pb-8',
    icon: '!mt-0 !mb-4 !scale-90',
    title: '!p-0 !font-urbanist !text-2xl !font-bold !text-slate-900',
    htmlContainer: '!mb-0 !mt-3 !px-0 !text-sm !leading-relaxed !text-slate-600',
    actions: '!mt-7 !flex !w-full !flex-wrap !justify-center !gap-3',
    confirmButton: '!m-0 !rounded-xl !bg-blue-600 !px-5 !py-3 !text-sm !font-semibold !text-white !transition-colors hover:!bg-blue-700 focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-blue-600',
    cancelButton: '!m-0 !rounded-xl !border !border-slate-200 !bg-white !px-5 !py-3 !text-sm !font-semibold !text-slate-700 !transition-colors hover:!bg-slate-50 focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-blue-600',
  },
};

let dialogQueue = Promise.resolve();

function openDialog(options) {
  const result = dialogQueue.then(() => Swal.fire(options));
  dialogQueue = result.then(() => undefined, () => undefined);
  return result;
}

export async function confirmAdminAction({ title, message, confirmLabel, danger = false }) {
  const result = await openDialog({
    ...baseOptions,
    titleText: title,
    text: message,
    icon: danger ? 'warning' : 'question',
    iconColor: danger ? '#e11d48' : '#2E7DFF',
    showCancelButton: true,
    reverseButtons: true,
    focusCancel: true,
    confirmButtonText: confirmLabel,
    cancelButtonText: i18n.t('Cancel'),
    customClass: {
      ...baseOptions.customClass,
      ...(danger && { confirmButton: '!m-0 !rounded-xl !bg-rose-700 !px-5 !py-3 !text-sm !font-semibold !text-white !transition-colors hover:!bg-rose-800 focus-visible:!outline-2 focus-visible:!outline-offset-2 focus-visible:!outline-rose-700' }),
    },
  });
  return result.isConfirmed;
}

export function showAdminNotice(message, tone = 'error') {
  const titles = { success: 'Success', warning: 'Warning', error: 'Error' };
  const colors = { success: '#047857', warning: '#d97706', error: '#e11d48' };
  return openDialog({
    ...baseOptions,
    titleText: i18n.t(titles[tone]),
    text: message,
    icon: tone,
    iconColor: colors[tone],
    confirmButtonText: i18n.t('OK'),
  });
}
