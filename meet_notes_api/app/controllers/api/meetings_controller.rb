module Api
  class MeetingsController < BaseController
    UUID_REGEX = /\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z/i

    before_action :authenticate_user!
    rescue_from ActiveRecord::RecordNotFound, with: :render_session_not_found

    def index
      meetings = current_user.meetings.recent
      render json: meetings.map { |meeting| meeting_json(meeting) }
    end

    def show
      render json: meeting_json(meeting)
    end

    def create
      meeting = current_user.meetings.build(meeting_params)

      if meeting.save
        render json: meeting_json(meeting), status: :ok
      else
        render_error(meeting.errors.full_messages.join(", "), status: :unprocessable_entity)
      end
    end

    def update
      if meeting.update(meeting_params.to_h.compact)
        render json: meeting_json(meeting)
      else
        render_error(meeting.errors.full_messages.join(", "), status: :unprocessable_entity)
      end
    end

    def destroy
      meeting.destroy!
      render json: { ok: true }, status: :ok
    end

    private

    def meeting
      @meeting ||= begin
        raise ActiveRecord::RecordNotFound unless params[:id].to_s.match?(UUID_REGEX)

        current_user.meetings.find(params[:id])
      end
    end

    def meeting_params
      permitted = params.permit(
        :title,
        :participants,
        :date,
        :mode,
        :duration_sec,
        :duration_label,
        :transcript,
        notes: { requirements: [], action_items: [] }
      )

      normalize_notes!(permitted)
      permitted
    end

    def normalize_notes!(permitted)
      return unless permitted[:notes]

      notes = permitted[:notes].to_h.stringify_keys
      permitted[:notes] = {
        "requirements" => Array(notes["requirements"]),
        "action_items" => Array(notes["action_items"])
      }
    end

    def meeting_json(meeting)
      notes = meeting.notes.is_a?(Hash) ? meeting.notes.stringify_keys : Meeting::DEFAULT_NOTES

      {
        id: meeting.id,
        owner_id: meeting.user_id,
        title: meeting.title,
        participants: meeting.participants,
        date: meeting.date&.iso8601 || "",
        mode: meeting.mode,
        duration_sec: meeting.duration_sec,
        duration_label: meeting.duration_label,
        transcript: meeting.transcript,
        notes: {
          requirements: notes["requirements"] || [],
          action_items: notes["action_items"] || []
        },
        created_at: meeting.created_at.iso8601,
        updated_at: meeting.updated_at.iso8601
      }
    end

    def render_session_not_found(_exception = nil)
      render_error("Session not found", status: :not_found)
    end
  end
end
