// Route-level loading is handled by <Suspense> fallbacks (PageSuspense). A fixed artificial delay on
// every navigation made the app feel slow, so this is now a transparent wrapper.
const PageTransitionLoader = ({ children }) => children;

export default PageTransitionLoader;
