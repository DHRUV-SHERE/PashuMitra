import Spinner from "../../components/Common/Spinner";

const LoadingScreen = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-white">
    <Spinner size={48} label="Loading" />
  </div>
);

export default LoadingScreen;
