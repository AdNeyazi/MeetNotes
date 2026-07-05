module Api
  class RootController < BaseController
    def show
      render json: { service: "MeetNotes API", ok: true }
    end
  end
end
