import { Outlet } from "react-router-dom";
import Brand from "../components/Brand";
import Icon from "../components/Icon";

const PublicLayout = () => {
    const barHeights = [36, 58, 45, 76, 62, 92, 72, 110, 95, 130];

    return (
        <main className="auth-layout">
            <aside className="auth-story">
                <Brand />

                <div className="auth-pitch">
                    <span className="eyebrow">
                        A LITTLE CLARITY. A LOT MORE CONTROL.
                    </span>

                    <h1>
                        All your subscriptions.
                        <br />
                        <em>One clear picture.</em>
                    </h1>

                    <p>
                        A calmer way to keep track of what you pay for.
                        Make room for the things that matter.
                    </p>

                    <div className="preview-card">
                        <div className="row">
                            <span>Your monthly overview</span>
                            <span className="tag">PREVIEW</span>
                        </div>

                        <strong>
                            More clarity.
                            <br />
                            Fewer surprises.
                        </strong>

                        <div className="mini-bars" aria-hidden="true">
                            {barHeights.map((height, index) => (
                                <i key={index} style={{ height }} />
                            ))}
                        </div>

                        <div className="row">
                            <span>Subscriptions, simplified</span>
                            <Icon name="chart" />
                        </div>
                    </div>

                    <div className="auth-benefit">
                        <Icon name="shield" />
                        <span>Your account. Your personal workspace.</span>
                    </div>
                </div>

                <small>
                    Smart Subscription Tracker · Built for everyday clarity
                </small>
            </aside>

            <section className="auth-form-area">
                <Outlet />
                <p className="auth-footer">
                    A smarter start to managing your subscriptions.
                </p>
            </section>
        </main>
    );
};

export default PublicLayout;

