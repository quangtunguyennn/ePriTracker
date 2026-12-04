import { useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { crawlPreviewEvents, deleteEvent, postEvent, togglePublishEvent } from '../../api/eventApi';
import { RefreshCw } from 'lucide-react';
import { LoadingRow, PANEL, Pill } from './ui';
import { useTranslation } from 'react-i18next';
import { confirmAdminAction, showAdminNotice } from './dialog';

// Tiki events: the Admin previews / publishes / unpublishes / deletes (moved as is from Admin.jsx, behaviour unchanged)
export default function TikiEventsPanel() {
  const { t } = useTranslation();
  const [isCrawling, setIsCrawling] = useState(false);

  const [previewEvents, setPreviewEvents] = useState([]);

  // Error with a server response → show the backend message; no response → connection lost
  const handleCrawlEvents = async () => {
    setIsCrawling(true);
    try {
      setPreviewEvents(await crawlPreviewEvents());
    } catch (error) {
      console.error(error);
      if (error.response) {
        await showAdminNotice(t('Error: {{message}}', { message: getErrorMessage(error, t('Request failed')) }));
      } else {
        await showAdminNotice(t('Unable to connect to the backend server!'));
      }
    } finally {
      setIsCrawling(false);
    }
  };

  const handlePostEvent = async (tikiEvent) => {
    try {
      // The BE scrapes right after publishing and reports the product count (0 = coupon page / sale not open → users will see it empty)
      const result = await postEvent(tikiEvent);
      await showAdminNotice(result?.productCount === 0 ? result.message : (result?.message ?? t('Event published successfully!')), result?.productCount === 0 ? 'warning' : 'success');
      // Re-run the crawl to get the latest event ID
      handleCrawlEvents();
    } catch (error) {
      console.error(error);
      await showAdminNotice(error.response ? t('Error: {{message}}', { message: getErrorMessage(error, t('Request failed')) }) : t('Unable to connect to the backend server!'));
    }
  };

  const handleTogglePublish = async (eventId) => {
    try {
      await togglePublishEvent(eventId);
      // Update the list in memory, no full reload needed
      setPreviewEvents(prev => prev.map(evt =>
        evt.eventId === eventId ? { ...evt, isPublished: !evt.isPublished } : evt
      ));
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    // 1. Confirm first so the Admin does not delete by mistake
    const isConfirm = await confirmAdminAction({
      title: t('Delete'),
      message: t("This event has ended on Tiki. Are you sure you want to delete it from the system?"),
      confirmLabel: t('Delete'),
      danger: true,
    });
    if (!isConfirm) return;

    try {
      // 2. Call the delete API
      await deleteEvent(eventId);
      // 3. Deleted → fetch the events again to refresh the list
      handleCrawlEvents();
    } catch (error) {
      console.error(error);
      if (error.response) {
        await showAdminNotice(t('Delete failed: {{message}}', { message: getErrorMessage(error, t('Unknown error')) }));
      } else {
        await showAdminNotice(t('Network error: Cannot connect to the server!'));
      }
    }
  };

  return (
    <div className="space-y-6">

      <div className={`${PANEL} flex flex-wrap justify-between items-center gap-4 p-6`}>
        <div>
          <h3 className="text-base font-semibold text-slate-900">{t("Sync events from Tiki")}</h3>
          <p className="text-sm text-slate-500 mt-0.5">{t("Scan the latest promotional campaigns on the Tiki homepage, then publish the ones you want.")}</p>
        </div>

        <button
          onClick={handleCrawlEvents}
          disabled={isCrawling}
          className="inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw size={16} className={isCrawling ? 'animate-spin' : ''} aria-hidden="true" />
          {isCrawling ? t('Fetching events…') : t('Fetch events')}
        </button>
      </div>

      <div className={`${PANEL} overflow-x-auto`}>
        {previewEvents.length === 0 ? (
          <LoadingRow text={isCrawling ? t('Fetching events from Tiki…') : t('Fetch events to review and publish Tiki campaigns.')} />
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="px-5 py-3 font-medium">{t("Image")}</th>
                <th className="px-5 py-3 font-medium">{t("Event")}</th>
                <th className="px-5 py-3 font-medium text-center">{t("Status")}</th>
                <th className="px-5 py-3 font-medium text-center">{t("Action")}</th>
              </tr>
            </thead>
            <tbody>
              {previewEvents.map((evt, idx) => {
                const isSavedInDb = evt.eventId && evt.eventId !== "00000000-0000-0000-0000-000000000000";
                const isPublished = evt.isPublished === true;
                const isExpired = evt.isExpired === true;

                return (
                  <tr key={idx} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-white">
                        <img src={evt.imageUrl} alt={evt.title} className="w-full h-full object-cover" />
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-slate-900 font-medium mb-1">{evt.title}</p>
                      <a href={evt.eventLink} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline text-xs truncate block max-w-xs">
                        {evt.eventLink}
                      </a>
                    </td>
                    <td className="px-5 py-4 text-center">
                      {isExpired ? <Pill>{t("Expired")}</Pill>
                        : !isSavedInDb ? <Pill tone="info">{t("Pending review")}</Pill>
                        : isPublished ? <Pill tone="good">{t("Live")}</Pill>
                        : <Pill tone="bad">{t("Hidden")}</Pill>}
                      {/* Latest scraped product count (null = not scraped yet) – 0 means users opening the event will see it empty */}
                      {!isExpired && evt.liveProductCount === 0 && (
                        <span className="mt-2 block text-xs font-medium text-amber-800" title={t("This page has no products right now (coupon page or the sale has not started)")}>
                          {t("No products")}
                        </span>
                      )}
                      {!isExpired && evt.liveProductCount > 0 && (
                        <span className="mt-2 block text-xs text-slate-500">{t("{{count}} products", { count: evt.liveProductCount })}</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center">
                      {isExpired ? (
                        <button onClick={() => handleDeleteEvent(evt.eventId)}
                          className="px-3.5 py-1.5 rounded-lg text-sm font-medium border border-rose-200 text-rose-700 hover:bg-rose-50">
                          {t("Delete")}
                        </button>
                      ) : !isSavedInDb ? (
                        <button onClick={() => handlePostEvent(evt)}
                          className="px-3.5 py-1.5 rounded-lg text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600">
                          {t("Publish")}
                        </button>
                      ) : (
                        <button onClick={() => handleTogglePublish(evt.eventId)}
                          className="px-3.5 py-1.5 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50">
                          {isPublished ? t('Unpublish') : t('Republish')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
