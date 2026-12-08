import {
  GitHubNotification,
  PullRequestDetails,
  GitHubTeam,
  NotificationFilter,
  Logger,
} from "./types";

export class MergedClosedPRFilter implements NotificationFilter {
  private logger: Logger;
  private currentUser: string;
  private getUserTeams: () => GitHubTeam[] | null;

  constructor(
    currentUser: string,
    logger: Logger,
    getUserTeams: () => GitHubTeam[] | null
  ) {
    this.currentUser = currentUser;
    this.logger = logger;
    this.getUserTeams = getUserTeams;
  }

  shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): boolean {
    // Only process PullRequest notifications
    if (notification.subject.type !== "PullRequest") {
      return false;
    }

    // If we don't have PR details, we can't make a decision
    if (!prDetails) {
      this.logger.debug(
        `No PR details available for notification ${notification.id}`
      );
      return false;
    }

    if (prDetails.state === "closed") {
      this.logger.debug(`PR ${prDetails.number} is closed, marking as done`);
      return true;
    }

    if (prDetails.merged === true) {
      this.logger.debug(`PR ${prDetails.number} is merged, marking as done`);
      return true;
    }

    // Check if user is a direct reviewer (not just part of a team)
    const isDirectReviewer = this.isDirectReviewer(prDetails);
    if (isDirectReviewer) {
      this.logger.debug(
        `User ${this.currentUser} is a direct reviewer for PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is the author of the PR
    const isAuthor = prDetails.user.login === this.currentUser;
    if (isAuthor) {
      this.logger.debug(
        `User ${this.currentUser} is the author of PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is assigned to the PR
    const isAssigned = prDetails.assignees.some(
      (assignee) => assignee.login === this.currentUser
    );
    if (isAssigned) {
      this.logger.debug(
        `User ${this.currentUser} is assigned to PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    this.logger.info(
      `PR ${prDetails.number}, user is not directly involved, marking as done`
    );
    return true;
  }

  private isDirectReviewer(prDetails: PullRequestDetails): boolean {
    // Check if user is in the requested reviewers list
    const isRequestedReviewer = prDetails.requested_reviewers.some(
      (reviewer) => reviewer.login === this.currentUser
    );

    if (isRequestedReviewer) {
      return true;
    }

    // Check if any of the user's teams are in the requested teams list
    const userTeams = this.getUserTeams();
    if (userTeams) {
      const isTeamReviewer = prDetails.requested_teams.some((requestedTeam) =>
        userTeams.some(
          (userTeam) =>
            userTeam.name === requestedTeam.name ||
            userTeam.slug === requestedTeam.name
        )
      );

      if (isTeamReviewer) {
        this.logger.debug(
          `User ${this.currentUser} is a direct reviewer through team membership`
        );
        return true;
      }
    }

    return false;
  }
}

export class RenovatePRFilter implements NotificationFilter {
  private logger: Logger;
  private currentUser: string;

  constructor(currentUser: string, logger: Logger) {
    this.currentUser = currentUser;
    this.logger = logger;
  }

  shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): boolean {
    // Only process PullRequest notifications
    if (notification.subject.type !== "PullRequest") {
      return false;
    }

    // If we don't have PR details, we can't make a decision
    if (!prDetails) {
      this.logger.debug(
        `No PR details available for notification ${notification.id}`
      );
      return false;
    }

    // Check if PR is opened by Renovate app
    const isRenovatePR =
      prDetails.user.login === "renovate-sh-app[bot]" &&
      prDetails.user.type === "Bot";

    if (!isRenovatePR) {
      this.logger.debug(
        `PR ${prDetails.number} is not from Renovate, not marking as done`
      );
      return false;
    }

    // Check if user is a direct reviewer (not just part of a team)
    const isDirectReviewer = this.isDirectReviewer(prDetails);
    if (isDirectReviewer) {
      this.logger.debug(
        `User ${this.currentUser} is a direct reviewer for Renovate PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is the author of the PR (shouldn't happen with Renovate, but just in case)
    const isAuthor = prDetails.user.login === this.currentUser;
    if (isAuthor) {
      this.logger.debug(
        `User ${this.currentUser} is the author of Renovate PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is assigned to the PR
    const isAssigned = prDetails.assignees.some(
      (assignee) => assignee.login === this.currentUser
    );
    if (isAssigned) {
      this.logger.debug(
        `User ${this.currentUser} is assigned to Renovate PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    this.logger.info(
      `Renovate PR ${prDetails.number} opened by ${prDetails.user.login} and user is not directly involved, marking as done`
    );
    return true;
  }

  private isDirectReviewer(prDetails: PullRequestDetails): boolean {
    // Check if user is in the requested reviewers list
    const isRequestedReviewer = prDetails.requested_reviewers.some(
      (reviewer) => reviewer.login === this.currentUser
    );

    if (isRequestedReviewer) {
      return true;
    }

    return false;
  }
}

export class DependabotPRFilter implements NotificationFilter {
  private logger: Logger;
  private currentUser: string;

  constructor(currentUser: string, logger: Logger) {
    this.currentUser = currentUser;
    this.logger = logger;
  }

  shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): boolean {
    // Only process PullRequest notifications
    if (notification.subject.type !== "PullRequest") {
      return false;
    }

    // If we don't have PR details, we can't make a decision
    if (!prDetails) {
      this.logger.debug(
        `No PR details available for notification ${notification.id}`
      );
      return false;
    }

    // Check if PR is opened by Dependabot app
    const isDependabotPR =
      prDetails.user.login === "dependabot[bot]" &&
      prDetails.user.type === "Bot";

    if (!isDependabotPR) {
      this.logger.debug(
        `PR ${prDetails.number} is not from Dependabot, not marking as done`
      );
      return false;
    }

    // Check if user is a direct reviewer (not just part of a team)
    const isDirectReviewer = this.isDirectReviewer(prDetails);
    if (isDirectReviewer) {
      this.logger.debug(
        `User ${this.currentUser} is a direct reviewer for Dependabot PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is the author of the PR (shouldn't happen with Dependabot, but just in case)
    const isAuthor = prDetails.user.login === this.currentUser;
    if (isAuthor) {
      this.logger.debug(
        `User ${this.currentUser} is the author of Dependabot PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is assigned to the PR
    const isAssigned = prDetails.assignees.some(
      (assignee) => assignee.login === this.currentUser
    );
    if (isAssigned) {
      this.logger.debug(
        `User ${this.currentUser} is assigned to Dependabot PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    this.logger.info(
      `Dependabot PR ${prDetails.number} opened by ${prDetails.user.login} and user is not directly involved, marking as done`
    );
    return true;
  }

  private isDirectReviewer(prDetails: PullRequestDetails): boolean {
    // Check if user is in the requested reviewers list
    const isRequestedReviewer = prDetails.requested_reviewers.some(
      (reviewer) => reviewer.login === this.currentUser
    );

    if (isRequestedReviewer) {
      return true;
    }

    return false;
  }
}

export class PluginsPlatformBotPRFilter implements NotificationFilter {
  private logger: Logger;
  private currentUser: string;

  constructor(currentUser: string, logger: Logger) {
    this.currentUser = currentUser;
    this.logger = logger;
  }

  shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): boolean {
    // Only process PullRequest notifications
    if (notification.subject.type !== "PullRequest") {
      return false;
    }

    // If we don't have PR details, we can't make a decision
    if (!prDetails) {
      this.logger.debug(
        `No PR details available for notification ${notification.id}`
      );
      return false;
    }

    // Check if PR is opened by Dependabot app
    const isDependabotPR =
      prDetails.user.login === "grafana-plugins-platform-bot[bot]" &&
      prDetails.user.type === "Bot";

    if (!isDependabotPR) {
      this.logger.debug(
        `PR ${prDetails.number} is not from Plugins Platform Bot, not marking as done`
      );
      return false;
    }

    // Check if user is a direct reviewer (not just part of a team)
    const isDirectReviewer = this.isDirectReviewer(prDetails);
    if (isDirectReviewer) {
      this.logger.debug(
        `User ${this.currentUser} is a direct reviewer for Plugins Platform Bot PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is the author of the PR (shouldn't happen with Dependabot, but just in case)
    const isAuthor = prDetails.user.login === this.currentUser;
    if (isAuthor) {
      this.logger.debug(
        `User ${this.currentUser} is the author of Plugins Platform Bot PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    // Check if user is assigned to the PR
    const isAssigned = prDetails.assignees.some(
      (assignee) => assignee.login === this.currentUser
    );
    if (isAssigned) {
      this.logger.debug(
        `User ${this.currentUser} is assigned to Plugins Platform Bot PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    this.logger.info(
      `Plugins Platform Bot PR ${prDetails.number} opened by ${prDetails.user.login} and user is not directly involved, marking as done`
    );
    return true;
  }

  private isDirectReviewer(prDetails: PullRequestDetails): boolean {
    // Check if user is in the requested reviewers list
    const isRequestedReviewer = prDetails.requested_reviewers.some(
      (reviewer) => reviewer.login === this.currentUser
    );

    if (isRequestedReviewer) {
      return true;
    }

    return false;
  }
}
export class ReleasePleasePRFilter implements NotificationFilter {
  private logger: Logger;
  private currentUser: string;

  constructor(currentUser: string, logger: Logger) {
    this.currentUser = currentUser;
    this.logger = logger;
  }

  shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): boolean {
    // Only process PullRequest notifications
    if (notification.subject.type !== "PullRequest") {
      return false;
    }

    // If we don't have PR details, we can't make a decision
    if (!prDetails) {
      this.logger.debug(
        `No PR details available for notification ${notification.id}`
      );
      return false;
    }

    // Release-please always opens its release PRs from a branch with this
    // prefix, regardless of which bot or app runs it.
    const isReleasePleasePR =
      prDetails.user.type === "Bot" &&
      prDetails.head?.ref?.startsWith("release-please--") === true;

    if (!isReleasePleasePR) {
      return false;
    }

    // Release PRs request reviews from the whole team, so being a requested
    // reviewer is not a signal that action is needed. Being assigned is.
    const isAssigned = prDetails.assignees.some(
      (assignee) => assignee.login === this.currentUser
    );
    if (isAssigned) {
      this.logger.debug(
        `User ${this.currentUser} is assigned to release-please PR ${prDetails.number}, not marking as done`
      );
      return false;
    }

    this.logger.info(
      `Release-please PR ${prDetails.number} opened by ${prDetails.user.login}, marking as done`
    );
    return true;
  }
}

export class SecurityMirrorDepsFilter implements NotificationFilter {
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  shouldMarkAsDone(
    notification: GitHubNotification,
    _prDetails?: PullRequestDetails
  ): boolean {
    // The security mirror is kept in sync through other means, so dependency
    // update notifications there never require action.
    if (
      notification.repository.full_name !== "grafana/grafana-security-mirror"
    ) {
      return false;
    }

    if (!notification.subject.title.startsWith("deps(")) {
      return false;
    }

    this.logger.info(
      `Dependency notification "${notification.subject.title}" in security mirror, marking as done`
    );
    return true;
  }
}

export class NoisyTeamReviewRequestFilter implements NotificationFilter {
  // Teams so large that a review request through them does not mean the
  // current user personally needs to act. Matched by org and team slug.
  private static readonly NOISY_TEAMS = [{ org: "grafana", slug: "data-sources" }];

  private logger: Logger;
  private currentUser: string;
  private getUserTeams: () => GitHubTeam[] | null;
  private listReviewers: (
    owner: string,
    repo: string,
    pullNumber: number
  ) => Promise<string[]>;

  constructor(
    currentUser: string,
    logger: Logger,
    getUserTeams: () => GitHubTeam[] | null,
    listReviewers: (
      owner: string,
      repo: string,
      pullNumber: number
    ) => Promise<string[]>
  ) {
    this.currentUser = currentUser;
    this.logger = logger;
    this.getUserTeams = getUserTeams;
    this.listReviewers = listReviewers;
  }

  async shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): Promise<boolean> {
    if (notification.subject.type !== "PullRequest" || !prDetails) {
      return false;
    }

    // Only act on threads we follow because of a review request. Any other
    // reason (author, mention, team_mention, comment, assign, manual, ...)
    // means something ties the user to the PR, so keep it.
    if (notification.reason !== "review_requested") {
      return false;
    }

    if (prDetails.user.login === this.currentUser) {
      return false;
    }

    if (prDetails.assignees.some((a) => a.login === this.currentUser)) {
      return false;
    }

    if (prDetails.requested_reviewers.some((r) => r.login === this.currentUser)) {
      return false;
    }

    const org = notification.repository.owner.login;
    const isNoisy = (slug: string) =>
      NoisyTeamReviewRequestFilter.NOISY_TEAMS.some(
        (t) => t.org === org && t.slug === slug
      );

    // Keep the thread if any team of the user, other than a noisy one, is
    // still requested. GitHub removes a team from requested_teams once a
    // member reviews, so an empty list (or only noisy teams) means the
    // request that notified us is either noisy or already handled.
    const otherRequestedTeams = (prDetails.requested_teams ?? []).filter(
      (t) => !isNoisy(t.slug)
    );
    if (otherRequestedTeams.length > 0) {
      const userTeams = this.getUserTeams();
      if (userTeams === null) {
        // Team data is unknown, so we cannot rule out one of the user's teams.
        return false;
      }
      const isMyTeamRequested = otherRequestedTeams.some((requested) =>
        userTeams.some(
          (mine) => mine.organization.login === org && mine.slug === requested.slug
        )
      );
      if (isMyTeamRequested) {
        this.logger.debug(
          `A team of ${this.currentUser} is requested on PR ${prDetails.number}, not marking as done`
        );
        return false;
      }
    }

    // Last, and only when everything else passed: the user already took part
    // by submitting a review. This costs an API call.
    try {
      const reviewers = await this.listReviewers(
        org,
        notification.repository.name,
        prDetails.number
      );
      if (reviewers.includes(this.currentUser)) {
        this.logger.debug(
          `User ${this.currentUser} already reviewed PR ${prDetails.number}, not marking as done`
        );
        return false;
      }
    } catch (error) {
      this.logger.warn(
        `Could not list reviews for PR ${prDetails.number}, not marking as done:`,
        error
      );
      return false;
    }

    this.logger.info(
      `PR ${prDetails.number} requests review only through a noisy team (or the team request is done), marking as done`
    );
    return true;
  }
}

export class CompositeFilter implements NotificationFilter {
  private filters: NotificationFilter[];
  private logger: Logger;

  constructor(filters: NotificationFilter[], logger: Logger) {
    this.filters = filters;
    this.logger = logger;
  }

  async shouldMarkAsDone(
    notification: GitHubNotification,
    prDetails?: PullRequestDetails
  ): Promise<boolean> {
    // If any filter says we should mark as done, we mark it as done
    for (const filter of this.filters) {
      if (await filter.shouldMarkAsDone(notification, prDetails)) {
        this.logger.debug(
          `Filter ${filter.constructor.name} says to mark notification ${notification.id} as done`
        );
        return true;
      }
    }

    this.logger.debug(`No filters matched for notification ${notification.id}`);
    return false;
  }
}
